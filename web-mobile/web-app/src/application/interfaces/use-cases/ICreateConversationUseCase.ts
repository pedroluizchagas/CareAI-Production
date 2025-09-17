import {
  CreateConversationRequest,
  CreateConversationResponse,
} from '../../use-cases/chat/CreateConversationUseCase'

export interface ICreateConversationUseCase {
  execute(
    request: CreateConversationRequest
  ): Promise<CreateConversationResponse>
}
