# Whisper Service - Transcrição de áudio usando OpenAI Whisper API
import openai
import os
import tempfile
import logging
from typing import Optional, Dict, Any
import aiofiles
from fastapi import UploadFile
import httpx

logger = logging.getLogger(__name__)

class WhisperService:
    """
    Serviço para transcrição de áudio usando OpenAI Whisper API
    Suporta múltiplos formatos de áudio e processamento assíncrono
    """
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            logger.warning("OPENAI_API_KEY não configurada. Transcrições de áudio não funcionarão.")
        
        # Configuração do cliente OpenAI
        openai.api_key = self.api_key
        
        # Formatos de áudio suportados
        self.supported_formats = {
            'audio/mpeg': '.mp3',
            'audio/mp4': '.m4a', 
            'audio/wav': '.wav',
            'audio/webm': '.webm',
            'audio/ogg': '.ogg',
            'audio/flac': '.flac'
        }
        
        # Configurações de transcrição
        self.transcription_config = {
            'model': 'whisper-1',
            'language': 'pt',  # Português brasileiro
            'temperature': 0.2,  # Mais determinístico
            'response_format': 'json'
        }
        
        logger.info("WhisperService inicializado")
    
    async def transcribe_audio(
        self, 
        audio_file: UploadFile,
        user_id: str,
        enhance_for_commands: bool = True
    ) -> Dict[str, Any]:
        """
        Transcreve áudio usando Whisper API
        
        Args:
            audio_file: Arquivo de áudio enviado
            user_id: ID do usuário para logging
            enhance_for_commands: Se deve otimizar para comandos de voz
            
        Returns:
            Dict com texto transcrito e metadados
        """
        if not self.api_key:
            return {
                'success': False,
                'error': 'OpenAI API key não configurada',
                'text': '',
                'confidence': 0.0
            }
        
        try:
            logger.info(f"Iniciando transcrição de áudio para user_id: {user_id}")
            
            # Valida formato do arquivo
            content_type = audio_file.content_type
            if content_type not in self.supported_formats:
                return {
                    'success': False,
                    'error': f'Formato de áudio não suportado: {content_type}',
                    'supported_formats': list(self.supported_formats.keys()),
                    'text': '',
                    'confidence': 0.0
                }
            
            # Cria arquivo temporário com extensão correta
            file_extension = self.supported_formats[content_type]
            
            with tempfile.NamedTemporaryFile(suffix=file_extension, delete=False) as temp_file:
                # Lê o conteúdo do arquivo de áudio
                audio_content = await audio_file.read()
                temp_file.write(audio_content)
                temp_file_path = temp_file.name
            
            try:
                # Configura prompt para melhor reconhecimento de comandos
                prompt = self._get_transcription_prompt(enhance_for_commands)
                
                # Chama Whisper API
                with open(temp_file_path, 'rb') as audio_file_handle:
                    response = await self._call_whisper_api(
                        audio_file_handle,
                        prompt
                    )
                
                # Processa resposta
                result = self._process_whisper_response(response, user_id)
                
                logger.info(f"Transcrição concluída para user_id: {user_id}, "
                          f"confidence: {result.get('confidence', 0.0)}")
                
                return result
                
            finally:
                # Remove arquivo temporário
                os.unlink(temp_file_path)
                
        except Exception as e:
            logger.error(f"Erro na transcrição de áudio para user_id {user_id}: {e}")
            return {
                'success': False,
                'error': str(e),
                'text': '',
                'confidence': 0.0
            }
    
    async def _call_whisper_api(self, audio_file_handle, prompt: str) -> Dict[str, Any]:
        """Chama a API do Whisper de forma assíncrona"""
        
        # Usando httpx para chamada assíncrona
        async with httpx.AsyncClient(timeout=30.0) as client:
            files = {
                'file': audio_file_handle,
                'model': (None, self.transcription_config['model']),
                'language': (None, self.transcription_config['language']),
                'temperature': (None, str(self.transcription_config['temperature'])),
                'response_format': (None, self.transcription_config['response_format']),
                'prompt': (None, prompt)
            }
            
            headers = {
                'Authorization': f'Bearer {self.api_key}'
            }
            
            response = await client.post(
                'https://api.openai.com/v1/audio/transcriptions',
                files=files,
                headers=headers
            )
            
            response.raise_for_status()
            return response.json()
    
    def _get_transcription_prompt(self, enhance_for_commands: bool) -> str:
        """
        Gera prompt otimizado para transcrição de comandos de voz
        """
        if enhance_for_commands:
            return """
Comandos comuns para assistente pessoal:
- Crie uma tarefa
- Agende um compromisso  
- Lembre-me de
- Liste minhas tarefas
- Rotina de treino
- Reunião às
- Comprar
- Estudar
- Família
- Trabalho
"""
        return ""
    
    def _process_whisper_response(self, response: Dict[str, Any], user_id: str) -> Dict[str, Any]:
        """
        Processa resposta da API Whisper e calcula confidence
        """
        text = response.get('text', '').strip()
        
        # Calcula confidence baseado no tamanho e qualidade da transcrição
        confidence = self._calculate_confidence(text, response)
        
        # Aplica pós-processamento para comandos
        processed_text = self._postprocess_text(text)
        
        return {
            'success': True,
            'text': processed_text,
            'original_text': text,
            'confidence': confidence,
            'language': response.get('language', 'pt'),
            'duration': response.get('duration'),
            'user_id': user_id
        }
    
    def _calculate_confidence(self, text: str, response: Dict[str, Any]) -> float:
        """
        Calcula score de confiança da transcrição
        """
        if not text:
            return 0.0
        
        # Factores para confidence score
        base_confidence = 0.8  # Base do Whisper
        
        # Penaliza textos muito curtos
        if len(text) < 5:
            base_confidence *= 0.5
        
        # Bonifica textos com palavras-chave de comando
        command_keywords = [
            'crie', 'criar', 'agende', 'lembre', 'liste', 'rotina',
            'tarefa', 'compromisso', 'reunião', 'treino'
        ]
        
        text_lower = text.lower()
        keyword_matches = sum(1 for keyword in command_keywords if keyword in text_lower)
        
        if keyword_matches > 0:
            base_confidence = min(0.95, base_confidence + (keyword_matches * 0.05))
        
        return round(base_confidence, 2)
    
    def _postprocess_text(self, text: str) -> str:
        """
        Pós-processamento do texto para melhorar comandos de voz
        """
        # Correções comuns de transcrição
        corrections = {
            'criar uma tarefa': 'crie uma tarefa',
            'agendar um': 'agende um',
            'lembrar de': 'lembre-me de',
            'às 7': 'às 07:00',
            'às 8': 'às 08:00',
            'às 9': 'às 09:00',
            'manhã': 'da manhã',
            'tarde': 'da tarde',
            'noite': 'da noite'
        }
        
        processed = text
        for original, correction in corrections.items():
            processed = processed.replace(original, correction)
        
        return processed.strip()
    
    def get_supported_formats(self) -> Dict[str, str]:
        """Retorna formatos de áudio suportados"""
        return self.supported_formats.copy()
    
    def is_configured(self) -> bool:
        """Verifica se o serviço está configurado corretamente"""
        return bool(self.api_key)

# Instância global do serviço
whisper_service = WhisperService() 