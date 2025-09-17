import {
  SendMessageRequest,
  SendMessageResponse,
} from '../../use-cases/chat/SendMessageUseCase'

export interface ISendMessageUseCase {
  execute(request: SendMessageRequest): Promise<SendMessageResponse>
}
