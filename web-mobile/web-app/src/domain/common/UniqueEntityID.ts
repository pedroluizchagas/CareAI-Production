import { Identifier } from './Identifier'

export class UniqueEntityID extends Identifier<string | number> {
  constructor(id?: string | number) {
    super(id ?? UniqueEntityID.generateNew())
  }

  private static generateNew(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}
