#!/usr/bin/env python3
"""
CareAI NLU Pipeline - POC
Processamento de Linguagem Natural usando LangChain e OpenAI
"""

import os
import json
import asyncio
import logging
from datetime import datetime
from typing import Dict, List, Optional, Any
from dataclasses import dataclass

import uvicorn
from fastapi import FastAPI, HTTPException, BackgroundTasks, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

# Carrega variáveis de ambiente
load_dotenv()

# LangChain imports
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain.memory import ConversationBufferMemory
from langchain.chains import ConversationChain
from langchain.prompts import PromptTemplate
from langchain.schema import Document

# Observabilidade
from prometheus_client import Counter, Histogram, generate_latest, CollectorRegistry, REGISTRY
import time

# Whisper service para transcrição de áudio
from whisper_service import whisper_service

# Configuração de logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Métricas Prometheus - Inicialização robusta para hot-reload
def init_prometheus_metrics():
    """Inicializa métricas Prometheus de forma segura para desenvolvimento"""
    global requests_total, processing_duration, confidence_histogram
    
    # Verifica se métricas já existem no registry
    existing_metrics = REGISTRY._names_to_collectors
    
    if 'nlu_requests_total' in existing_metrics:
        # Reutiliza métricas existentes em hot-reload
        requests_total = existing_metrics['nlu_requests_total']
        processing_duration = existing_metrics['nlu_processing_duration_seconds'] 
        confidence_histogram = existing_metrics['nlu_confidence_score']
        logger.info("Métricas Prometheus reutilizadas (hot-reload)")
    else:
        # Cria novas métricas
        requests_total = Counter(
            'nlu_requests_total', 
            'Total de requisições processadas pelo NLU Pipeline',
            ['intent', 'status']
        )
        processing_duration = Histogram(
            'nlu_processing_duration_seconds',
            'Tempo de processamento das requisições NLU em segundos'
        )
        confidence_histogram = Histogram(
            'nlu_confidence_score',
            'Distribuição dos scores de confiança do NLU',
            buckets=[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]
        )
        logger.info("Métricas Prometheus inicializadas")

# Inicializa métricas
init_prometheus_metrics()

# Modelos Pydantic
class ChatMessage(BaseModel):
    user_id: str
    content: str
    type: str = "text"
    correlation_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = None

class NLUResponse(BaseModel):
    intent: str
    confidence: float
    entities: Dict[str, Any]
    response: str
    suggestions: List[str]
    correlation_id: Optional[str] = None

@dataclass
class IntentClassification:
    intent: str
    confidence: float
    entities: Dict[str, Any]

class CareAINLU:
    """Motor de NLU do CareAI"""
    
    def __init__(self):
        # Verifica se a chave da API do OpenAI está configurada
        if not os.getenv("OPENAI_API_KEY"):
            logger.error("OPENAI_API_KEY não configurada. Configure a variável de ambiente.")
            raise ValueError("OPENAI_API_KEY não configurada. Configure a variável de ambiente OPENAI_API_KEY.")
        
        try:
            self.llm = ChatOpenAI(
                temperature=0.1,
                model_name="gpt-3.5-turbo",
                max_tokens=1000
            )
            
            self.embeddings = OpenAIEmbeddings()
            self.vector_store = None
            self.memory = ConversationBufferMemory()
            
            logger.info("CareAI NLU inicializado com sucesso")
        except Exception as e:
            logger.error(f"Erro ao inicializar CareAI NLU: {e}")
            raise
        
        # Templates de prompt otimizados para classificação de intents
        self.intent_template = PromptTemplate(
            input_variables=["message", "context"],
            template="""
Você é o CareAI, um assistente pessoal inteligente de nível empresarial especializado em:
- Gestão avançada de tarefas e produtividade
- Controle financeiro inteligente com Open Finance
- Organização de agenda e automações
- Análise de dados pessoais e insights

CONTEXTO DA CONVERSA: {context}
MENSAGEM DO USUÁRIO: "{message}"

CLASSIFICAÇÃO DE INTENTS:
Analise a mensagem e determine a intenção mais provável:

INTENTS PRINCIPAIS:
• greeting: Saudações, cumprimentos, início de conversa
• goodbye: Despedidas, encerramento de conversa
• create_task: Criar, adicionar, definir tarefas ou to-dos
• list_tasks: Listar, visualizar, consultar tarefas existentes
• update_task: Modificar, alterar, atualizar tarefas existentes
• delete_task: Remover, apagar, cancelar tarefas
• complete_task: Marcar tarefas como concluídas
• create_note: Criar, adicionar notas ou anotações
• search_notes: Buscar, encontrar notas existentes
• finance_query: Consultas sobre gastos, receitas, saldo
• finance_analysis: Análise financeira, relatórios, insights
• finance_transaction: Realizar transações, pagamentos, transferências
• schedule_reminder: Agendar lembretes, compromissos, eventos
• calendar_query: Consultar agenda, verificar disponibilidade
• data_analysis: Análise de dados pessoais, métricas, KPIs
• integration_setup: Configurar integrações, conectar contas
• settings: Configurações, preferências, personalização
• help: Ajuda, instruções, tutoriais
• unknown: Quando não conseguir classificar com confiança

EXTRAÇÃO DE ENTIDADES COM INTELIGÊNCIA TEMPORAL:
Para tarefas e rotinas, seja MUITO inteligente sobre tempo e contexto:

ANÁLISE TEMPORAL INTELIGENTE:
- "essa semana" = dias úteis restantes da semana atual
- "rotina de treino" = provavelmente não inclui fins de semana (pergunte se necessário)
- "todo dia" = todos os dias incluindo fins de semana
- "segunda a sexta" = apenas dias úteis
- Considere o horário atual vs horário solicitado

EXTRAÇÃO DE ENTIDADES:
{{
    "task_title": "título específico da tarefa/rotina",
    "description": "descrição adicional se fornecida",
    "time": "horário específico (formato HH:MM ou HH)",
    "date": "expressão temporal ('essa semana', 'todo dia', etc.)",
    "priority": "alta/medium/baixa baseado no contexto",
    "category": "categoria inferida (saúde, trabalho, pessoal, etc.)",
    "frequency": "frequência se for rotina (diário, semanal, etc.)",
    "amount": "valor monetário se aplicável",
    "location": "localização se aplicável"
}}

RESPOSTA CONTEXTUAL INTELIGENTE:
Para rotinas genéricas como "rotina de treino essa semana", sua resposta deve:
1. Confirmar o entendimento temporal
2. Explicar o que vai fazer
3. Mencionar que considerará horários inteligentemente

RESPOSTA EM JSON:
{{
    "intent": "nome_do_intent_identificado",
    "confidence": valor_entre_0_e_1,
    "entities": {{
        // entidades extraídas conforme estrutura acima
    }},
    "response": "resposta contextual e temporalmente inteligente"
}}

IMPORTANTE: Retorne APENAS o JSON válido, sem texto adicional.
"""
        )
        
        self._load_knowledge_base()
    
    def _load_knowledge_base(self):
        """Carrega base de conhecimento robusta para RAG"""
        try:
            # Base de conhecimento estruturada para o CareAI
            knowledge_docs = [
                Document(
                    page_content="""O CareAI é um assistente pessoal inteligente que oferece:
                    - Gestão completa de tarefas com priorização automática
                    - Organização de agenda com lembretes inteligentes
                    - Análise de produtividade e insights pessoais
                    - Integração com calendários e aplicativos de produtividade""",
                    metadata={
                        "type": "task_management",
                        "category": "core_features",
                        "priority": "high"
                    }
                ),
                Document(
                    page_content="""Funcionalidades financeiras do CareAI:
                    - Conexão segura com bancos via Open Finance (Pix, TED, boletos)
                    - Categorização automática de gastos usando ML
                    - Relatórios financeiros personalizados e alertas de gastos
                    - Análise de padrões de consumo e sugestões de economia
                    - Dashboard financeiro em tempo real com métricas KPI""",
                    metadata={
                        "type": "finance",
                        "category": "open_finance",
                        "priority": "high"
                    }
                ),
                Document(
                    page_content="""Sistema de notas e organização:
                    - Criação de notas com tags e categorias automáticas
                    - Busca semântica avançada em notas e documentos
                    - Lembretes contextuais baseados em localização e tempo
                    - Sincronização entre dispositivos com criptografia E2E""",
                    metadata={
                        "type": "notes",
                        "category": "organization",
                        "priority": "medium"
                    }
                ),
                Document(
                    page_content="""Capacidades de análise de dados:
                    - Processamento de linguagem natural avançado
                    - Análise de sentimentos e contexto emocional
                    - Geração de insights baseados em dados pessoais
                    - Relatórios automatizados e dashboards personalizados""",
                    metadata={
                        "type": "analytics",
                        "category": "data_processing",
                        "priority": "medium"
                    }
                ),
                Document(
                    page_content="""Integrações e automações:
                    - APIs para calendários (Google, Outlook, Apple)
                    - Webhooks para notificações em tempo real
                    - Automações baseadas em triggers e condições
                    - Integração com dispositivos IoT e smart home""",
                    metadata={
                        "type": "integrations",
                        "category": "automation",
                        "priority": "medium"
                    }
                )
            ]
            
            if knowledge_docs:
                self.vector_store = FAISS.from_documents(knowledge_docs, self.embeddings)
                logger.info(f"Base de conhecimento carregada: {len(knowledge_docs)} documentos indexados")
            else:
                logger.warning("Base de conhecimento vazia - operando sem RAG")
                
        except Exception as e:
            logger.error(f"Erro crítico ao carregar base de conhecimento: {e}")
            self.vector_store = None
    
    async def process_message(self, message: ChatMessage) -> NLUResponse:
        """Processa mensagem e retorna resposta com intent"""
        start_time = time.time()
        
        try:
            # Classificação de intent
            intent_result = await self._classify_intent(message)
            
            # Busca por contexto relevante (RAG)
            context = await self._get_relevant_context(message.content)
            
            # Gera resposta personalizada
            response_text = await self._generate_response(
                message, intent_result, context
            )
            
            # Sugestões baseadas no intent
            suggestions = self._get_suggestions(intent_result.intent)
            
            # Métricas de observabilidade
            duration = time.time() - start_time
            processing_duration.observe(duration)
            confidence_histogram.observe(intent_result.confidence)
            requests_total.labels(intent=intent_result.intent, status='success').inc()
            
            return NLUResponse(
                intent=intent_result.intent,
                confidence=intent_result.confidence,
                entities=intent_result.entities,
                response=response_text,
                suggestions=suggestions,
                correlation_id=message.correlation_id
            )
            
        except Exception as e:
            logger.error(f"Erro ao processar mensagem: {e}")
            requests_total.labels(intent='unknown', status='error').inc()
            
            return NLUResponse(
                intent="error",
                confidence=0.0,
                entities={},
                response="Desculpe, ocorreu um erro ao processar sua mensagem. Pode tentar novamente?",
                suggestions=["Tentar novamente", "Falar com suporte"],
                correlation_id=message.correlation_id
            )
    
    async def _classify_intent(self, message: ChatMessage) -> IntentClassification:
        """Classifica a intenção da mensagem"""
        context = message.context or {}
        
        prompt = self.intent_template.format(
            message=message.content,
            context=json.dumps(context, ensure_ascii=False)
        )
        
        try:
            response = await asyncio.to_thread(self.llm.predict, prompt)
            
            # Parse da resposta JSON
            result = json.loads(response.strip())
            
            return IntentClassification(
                intent=result.get('intent', 'unknown'),
                confidence=float(result.get('confidence', 0.5)),
                entities=result.get('entities', {})
            )
            
        except (json.JSONDecodeError, KeyError) as e:
            logger.warning(f"Erro ao parsear resposta do LLM: {e}")
            return IntentClassification(
                intent="unknown",
                confidence=0.3,
                entities={}
            )
    
    async def _get_relevant_context(self, query: str) -> List[str]:
        """Busca contexto relevante usando RAG"""
        if not self.vector_store:
            return []
        
        try:
            docs = await asyncio.to_thread(
                self.vector_store.similarity_search,
                query,
                k=3
            )
            return [doc.page_content for doc in docs]
        except Exception as e:
            logger.warning(f"Erro na busca por contexto: {e}")
            return []
    
    async def _generate_response(
        self, 
        message: ChatMessage, 
        intent: IntentClassification,
        context: List[str]
    ) -> str:
        """Gera resposta inteligente e contextualizada baseada no intent e RAG"""
        
        # Templates de resposta estruturados por categoria
        response_templates = {
            "greeting": {
                "base": "Olá! 👋 Sou o CareAI, seu assistente pessoal inteligente.",
                "contextual": "Estou aqui para ajudar com {capabilities}. Como posso ser útil hoje?",
                "capabilities": ["gestão de tarefas", "controle financeiro", "organização de agenda", "análise de dados"]
            },
            "goodbye": {
                "base": "Até logo! 👋",
                "contextual": "Foi um prazer ajudar você hoje. Estarei aqui sempre que precisar!",
                "followup": "Lembre-se: você pode me perguntar sobre tarefas, finanças ou qualquer coisa que precise organizar."
            },
            "create_task": {
                "base": "Perfeito! Vou ajudar você a criar uma nova tarefa. 📝",
                "contextual": "Para criar a melhor tarefa possível, preciso de alguns detalhes:",
                "questions": ["Qual é o título da tarefa?", "Há algum prazo específico?", "Qual a prioridade (alta, média, baixa)?"]
            },
            "list_tasks": {
                "base": "Vou listar suas tarefas para você! 📋",
                "contextual": "Aqui estão as opções de visualização disponíveis:",
                "options": ["Todas as tarefas", "Apenas pendentes", "Por prioridade", "Por data de vencimento"]
            },
            "finance_query": {
                "base": "Vamos analisar suas finanças! 💰",
                "contextual": "Posso mostrar informações sobre:",
                "options": ["Gastos do mês atual", "Análise por categoria", "Comparativo com mês anterior", "Projeções futuras"]
            },
            "finance_analysis": {
                "base": "Excelente! Vou preparar uma análise financeira detalhada. 📊",
                "contextual": "Com base nos seus dados, posso gerar:",
                "reports": ["Relatório de gastos", "Análise de tendências", "Sugestões de economia", "KPIs financeiros"]
            },
            "help": {
                "base": "Estou aqui para ajudar! 🤖",
                "contextual": "Sou especializado em:",
                "features": [
                    "🎯 Gestão inteligente de tarefas e produtividade",
                    "💳 Controle financeiro com Open Finance",
                    "📅 Organização de agenda e lembretes",
                    "📊 Análise de dados pessoais e insights",
                    "🔗 Integrações com seus apps favoritos"
                ]
            }
        }
        
        # Obtém template para o intent
        template = response_templates.get(intent.intent)
        
        if template:
            # Constrói resposta estruturada
            response_parts = [template["base"]]
            
            if "contextual" in template:
                if intent.intent == "greeting" and "capabilities" in template:
                    capabilities = ", ".join(template["capabilities"][:2])  # Primeiras 2 capabilities
                    response_parts.append(template["contextual"].format(capabilities=capabilities))
                else:
                    response_parts.append(template["contextual"])
            
            # Adiciona opções/questões específicas do intent
            if "questions" in template:
                response_parts.extend(template["questions"][:2])  # Máximo 2 questões
            elif "options" in template:
                response_parts.extend([f"• {option}" for option in template["options"][:3]])  # Máximo 3 opções
            elif "reports" in template:
                response_parts.extend([f"• {report}" for report in template["reports"][:3]])
            elif "features" in template:
                response_parts.extend(template["features"][:3])  # Máximo 3 features
            
            # Adiciona contexto do RAG se disponível
            if context and len(context) > 0:
                relevant_context = context[0][:200]  # Limita contexto
                response_parts.append(f"\n💡 *Dica: {relevant_context}*")
            
            return "\n\n".join(response_parts)
        
        # Fallback para intents não mapeados
        fallback_responses = [
            "Entendi sua solicitação! Como posso ajudar você com isso?",
            "Interessante! Me conte mais detalhes sobre o que precisa.",
            "Estou aqui para ajudar. Pode me dar mais informações sobre sua necessidade?"
        ]
        
        import random
        response = random.choice(fallback_responses)
        
        # Adiciona contexto relevante se disponível
        if context:
            response += f"\n\n💡 *Informação relevante: {context[0][:150]}...*"
            
        return response
    
    def _get_suggestions(self, intent: str) -> List[str]:
        """Retorna sugestões contextuais inteligentes baseadas no intent"""
        suggestions_map = {
            "greeting": [
                "💼 Criar uma nova tarefa",
                "💰 Ver meus gastos do mês",
                "📝 Adicionar uma nota rápida",
                "📅 Agendar um lembrete"
            ],
            "goodbye": [
                "📊 Ver resumo do dia",
                "⚙️ Configurar notificações",
                "🔄 Sincronizar dados"
            ],
            "create_task": [
                "📅 Definir prazo da tarefa",
                "🎯 Adicionar descrição detalhada",
                "⭐ Marcar como prioridade alta",
                "🔔 Criar lembrete automático"
            ],
            "list_tasks": [
                "✅ Ver apenas tarefas pendentes",
                "📊 Agrupar por prioridade",
                "📅 Ordenar por data de vencimento",
                "🔍 Filtrar por categoria"
            ],
            "update_task": [
                "📅 Alterar prazo",
                "⭐ Modificar prioridade",
                "📝 Editar descrição",
                "✅ Marcar como concluída"
            ],
            "delete_task": [
                "🗂️ Arquivar em vez de deletar",
                "📋 Ver tarefas relacionadas",
                "⚠️ Confirmar exclusão"
            ],
            "complete_task": [
                "🎉 Ver estatísticas de produtividade",
                "📊 Análise de tempo gasto",
                "🔄 Criar tarefas recorrentes similares"
            ],
            "create_note": [
                "🏷️ Adicionar tags",
                "📂 Escolher categoria",
                "🔗 Vincular a uma tarefa",
                "📷 Anexar imagem"
            ],
            "search_notes": [
                "🏷️ Buscar por tags",
                "📅 Filtrar por data",
                "📂 Navegar por categorias",
                "🔍 Busca semântica avançada"
            ],
            "finance_query": [
                "💳 Ver gastos por categoria",
                "📊 Comparar com mês anterior",
                "📈 Análise de tendências",
                "🎯 Definir orçamento"
            ],
            "finance_analysis": [
                "📊 Gerar relatório detalhado",
                "💡 Sugestões de economia",
                "📈 Projeções futuras",
                "🎯 Metas financeiras"
            ],
            "finance_transaction": [
                "💳 Historico de transações",
                "🔔 Configurar alertas de gastos",
                "🏦 Conectar nova conta",
                "📝 Categorizar gastos"
            ],
            "schedule_reminder": [
                "📅 Ver agenda do dia",
                "🔔 Configurar notificações",
                "🔄 Criar lembrete recorrente",
                "📍 Adicionar localização"
            ],
            "calendar_query": [
                "📅 Ver próximos compromissos",
                "⏰ Verificar disponibilidade",
                "🔄 Sincronizar calendários",
                "📊 Relatório de tempo"
            ],
            "data_analysis": [
                "📊 Dashboard personalizado",
                "📈 Métricas de produtividade",
                "🎯 KPIs pessoais",
                "📉 Análise de tendências"
            ],
            "integration_setup": [
                "🔗 Conectar Google Calendar",
                "💳 Configurar Open Finance",
                "📱 Sincronizar com apps",
                "⚙️ Gerenciar conexões"
            ],
            "settings": [
                "🔔 Configurar notificações",
                "🎨 Personalizar interface",
                "🔒 Configurações de privacidade",
                "🌐 Preferências de idioma"
            ],
            "help": [
                "📖 Tutorial completo",
                "💡 Dicas e truques",
                "🎥 Vídeos explicativos",
                "💬 Falar com suporte"
            ],
            "unknown": [
                "❓ Reformular pergunta",
                "💡 Ver comandos disponíveis",
                "📞 Falar com suporte",
                "🔍 Buscar na ajuda"
            ]
        }
        
        # Retorna sugestões para o intent ou sugestões padrão
        return suggestions_map.get(intent, [
            "❓ Como posso ajudar?",
            "💡 Ver mais opções",
            "📞 Falar com suporte",
            "🔍 Explorar recursos"
        ])

# Instância global do NLU (inicializada sob demanda)
nlu_engine = None

def get_nlu_engine():
    """Obtém a instância do NLU, criando se necessário"""
    global nlu_engine
    if nlu_engine is None:
        nlu_engine = CareAINLU()
    return nlu_engine

# FastAPI App
app = FastAPI(
    title="CareAI NLU Pipeline",
    description="Processamento de Linguagem Natural para o CareAI",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "nlu-pipeline",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/metrics")
async def metrics():
    """Endpoint de métricas Prometheus para observabilidade"""
    return generate_latest().decode('utf-8')

@app.post("/process", response_model=NLUResponse)
async def process_message(message: ChatMessage, background_tasks: BackgroundTasks):
    """Processa mensagem e retorna intent + resposta"""
    
    try:
        logger.info(f"Processando mensagem do usuário {message.user_id}: {message.content}")
        
        # Obtém instância do NLU (inicializa se necessário)
        engine = get_nlu_engine()
        
        # Processa mensagem
        result = await engine.process_message(message)
        
        # Log assíncrono para analytics
        background_tasks.add_task(
            log_interaction,
            message.user_id,
            message.content,
            result.intent,
            result.confidence
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Erro ao processar mensagem: {e}")
        raise HTTPException(status_code=500, detail="Erro interno do servidor")

@app.post("/transcribe", response_model=dict)
async def transcribe_audio(
    audio: UploadFile = File(...),
    user_id: str = None,
    background_tasks: BackgroundTasks = None
):
    """
    Transcreve áudio usando Whisper API e processa com NLU
    
    Fluxo completo: Áudio → Transcrição → Intent + Entities → Resposta
    """
    try:
        logger.info(f"Iniciando transcrição de áudio para user_id: {user_id}")
        
        # Verifica se Whisper está configurado
        if not whisper_service.is_configured():
            raise HTTPException(
                status_code=503, 
                detail="Serviço de transcrição não configurado. OPENAI_API_KEY necessária."
            )
        
        # Transcreve áudio usando Whisper
        transcription_result = await whisper_service.transcribe_audio(
            audio_file=audio,
            user_id=user_id or "anonymous",
            enhance_for_commands=True
        )
        
        if not transcription_result['success']:
            logger.error(f"Erro na transcrição: {transcription_result['error']}")
            raise HTTPException(status_code=400, detail=transcription_result['error'])
        
        transcribed_text = transcription_result['text']
        transcription_confidence = transcription_result['confidence']
        
        logger.info(f"Áudio transcrito com sucesso: '{transcribed_text}' (confidence: {transcription_confidence})")
        
        # Processa o texto transcrito com NLU
        chat_message = ChatMessage(
            user_id=user_id or "anonymous",
            content=transcribed_text,
            type="voice",
            context={"transcription_confidence": transcription_confidence}
        )
        
        # Obtém instância do NLU
        engine = get_nlu_engine()
        nlu_result = await engine.process_message(chat_message)
        
        # Combina resultados da transcrição e do NLU
        final_result = {
            "transcription": {
                "text": transcribed_text,
                "confidence": transcription_confidence,
                "original_text": transcription_result.get('original_text', ''),
                "language": transcription_result.get('language', 'pt')
            },
            "nlu": {
                "intent": nlu_result.intent,
                "confidence": nlu_result.confidence,
                "entities": nlu_result.entities,
                "response": nlu_result.response,
                "suggestions": nlu_result.suggestions
            },
            "combined_confidence": (transcription_confidence + nlu_result.confidence) / 2,
            "processing_type": "voice_to_action"
        }
        
        # Log assíncrono para analytics
        if background_tasks:
            background_tasks.add_task(
                log_voice_interaction,
                user_id or "anonymous",
                transcribed_text,
                nlu_result.intent,
                final_result["combined_confidence"],
                transcription_confidence
            )
        
        logger.info(f"Processamento de voz completo: intent={nlu_result.intent}, "
                   f"combined_confidence={final_result['combined_confidence']}")
        
        return final_result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro no processamento de áudio: {e}")
        raise HTTPException(status_code=500, detail="Erro interno no processamento de áudio")

@app.post("/audio-formats")
async def get_supported_audio_formats():
    """Retorna formatos de áudio suportados para transcrição"""
    return {
        "supported_formats": whisper_service.get_supported_formats(),
        "max_file_size": "25MB",
        "max_duration": "30 minutos",
        "recommended_format": "audio/webm",
        "sample_rate": "16kHz ou superior"
    }

async def log_voice_interaction(
    user_id: str, 
    transcribed_text: str, 
    intent: str, 
    combined_confidence: float,
    transcription_confidence: float
):
    """Log específico para interações de voz"""
    log_entry = {
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "interaction_type": "voice",
        "transcribed_text": transcribed_text,
        "text_length": len(transcribed_text),
        "intent": intent,
        "combined_confidence": combined_confidence,
        "transcription_confidence": transcription_confidence,
        "session_id": f"{user_id}_{datetime.utcnow().date()}"
    }
    
    logger.info(f"Voice Analytics: {json.dumps(log_entry)}")

async def log_interaction(user_id: str, message: str, intent: str, confidence: float):
    """Log de interação para analytics (assíncrono)"""
    log_entry = {
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "message_length": len(message),
        "intent": intent,
        "confidence": confidence,
        "session_id": f"{user_id}_{datetime.utcnow().date()}"
    }
    
    # TODO: Enviar para Kafka/Kinesis para analytics
    logger.info(f"Analytics: {json.dumps(log_entry)}")

@app.get("/intents")
async def list_available_intents():
    """Lista todos os intents disponíveis no CareAI NLU Pipeline"""
    return {
        "intents": {
            "conversation": [
                "greeting", "goodbye", "help"
            ],
            "task_management": [
                "create_task", "list_tasks", "update_task", 
                "delete_task", "complete_task"
            ],
            "notes": [
                "create_note", "search_notes"
            ],
            "finance": [
                "finance_query", "finance_analysis", "finance_transaction"
            ],
            "calendar": [
                "schedule_reminder", "calendar_query"
            ],
            "system": [
                "data_analysis", "integration_setup", "settings"
            ],
            "fallback": [
                "unknown"
            ]
        },
        "total_intents": 17,
        "description": "Sistema de classificação de intents para o CareAI",
        "version": "1.0.0",
        "last_updated": "2024-12-28"
    }

if __name__ == "__main__":
    logger.info("🚀 Iniciando CareAI NLU Pipeline...")
    
    # Configurações
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=os.getenv("ENVIRONMENT") == "development",
        log_level="info"
    ) 