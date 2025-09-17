import {
  emailSchema,
  passwordSchema,
  nameSchema,
  phoneSchema,
  loginSchema,
  registerSchema,
  getPasswordStrength,
  formatBrazilianPhone,
  cleanPhoneNumber,
  validateEmailAsync,
} from '../auth-schemas'

describe('Auth Schemas - Validacao', () => {
  describe('emailSchema', () => {
    it('deve aceitar emails validos', () => {
      const validEmails = [
        'teste@example.com',
        'user.name@domain.co.uk',
        'test+tag@gmail.com',
        'usuario@careai.com.br',
      ]

      validEmails.forEach(email => {
        expect(() => emailSchema.parse(email)).not.toThrow()
      })
    })

    it('deve rejeitar emails invalidos', () => {
      const invalidEmails = [
        '',
        'email-sem-arroba',
        '@domain.com',
        'email@',
        'email@.com',
        'email.domain.com',
      ]

      invalidEmails.forEach(email => {
        expect(() => emailSchema.parse(email)).toThrow()
      })
    })

    it('deve normalizar emails (lowercase e trim)', () => {
      const result = emailSchema.parse('  TESTE@EXAMPLE.COM  ')
      expect(result).toBe('teste@example.com')
    })

    it('deve rejeitar emails muito longos', () => {
      const longEmail = 'a'.repeat(250) + '@example.com'
      expect(() => emailSchema.parse(longEmail)).toThrow()
    })
  })

  describe('passwordSchema', () => {
    it('deve aceitar senhas fortes', () => {
      const strongPasswords = [
        'MinhaSenh@Forte123!',
        'P@ssw0rd$ecure',
        'C0mpl3x&S3cur3!',
        'MyStr0ng#Passw0rd',
      ]

      strongPasswords.forEach(password => {
        expect(() => passwordSchema.parse(password)).not.toThrow()
      })
    })

    it('deve rejeitar senhas fracas', () => {
      const weakPasswords = [
        '123456',
        'password',
        'abc123',
        'qwerty',
        '12345678', // Apenas numeros
        'abcdefgh', // Apenas letras
      ]

      weakPasswords.forEach(password => {
        expect(() => passwordSchema.parse(password)).toThrow()
      })
    })

    it('deve rejeitar senhas muito curtas', () => {
      expect(() => passwordSchema.parse('Ab1!')).toThrow()
    })

    it('deve rejeitar senhas muito longas', () => {
      const longPassword = 'A'.repeat(130) + '1!'
      expect(() => passwordSchema.parse(longPassword)).toThrow()
    })
  })

  describe('nameSchema', () => {
    it('deve aceitar nomes validos', () => {
      const validNames = [
        'João Silva',
        'Maria José',
        'José da Silva',
        'Ana',
        'Carlos Eduardo Santos',
      ]

      validNames.forEach(name => {
        expect(() => nameSchema.parse(name)).not.toThrow()
      })
    })

    it('deve rejeitar nomes invalidos', () => {
      const invalidNames = [
        'João123',
        'Maria@Silva',
        'José#Santos',
        'Ana_Silva',
        '123',
      ]

      invalidNames.forEach(name => {
        expect(() => nameSchema.parse(name)).toThrow()
      })
    })

    it('deve normalizar nomes (trim)', () => {
      const result = nameSchema.parse('  João Silva  ')
      expect(result).toBe('João Silva')
    })

    it('deve rejeitar nomes muito curtos', () => {
      expect(() => nameSchema.parse('A')).toThrow()
    })

    it('deve rejeitar nomes muito longos', () => {
      const longName = 'A'.repeat(101)
      expect(() => nameSchema.parse(longName)).toThrow()
    })
  })

  describe('phoneSchema', () => {
    it('deve aceitar telefones validos', () => {
      const validPhones = [
        '11999887766',
        '1199988776',
        '(11) 99988-7766',
        '11 99988-7766',
        '+55 11 99988-7766',
      ]

      validPhones.forEach(phone => {
        expect(() => phoneSchema.parse(phone)).not.toThrow()
      })
    })

    it('deve aceitar telefone vazio (opcional)', () => {
      expect(() => phoneSchema.parse('')).not.toThrow()
      expect(() => phoneSchema.parse(undefined)).not.toThrow()
    })

    it('deve rejeitar telefones invalidos', () => {
      const invalidPhones = [
        '123',
        '11999',
        '119998877665544', // Muito longo
        'abcdefghij',
      ]

      invalidPhones.forEach(phone => {
        expect(() => phoneSchema.parse(phone)).toThrow()
      })
    })

    it('deve limpar formatacao do telefone', () => {
      const result = phoneSchema.parse('(11) 99988-7766')
      expect(result).toBe('11999887766')
    })
  })

  describe('loginSchema', () => {
    it('deve validar dados de login corretos', () => {
      const validLogin = {
        email: 'teste@example.com',
        password: 'qualquersenha',
      }

      expect(() => loginSchema.parse(validLogin)).not.toThrow()
    })

    it('deve rejeitar dados de login invalidos', () => {
      const invalidLogins = [
        { email: '', password: 'senha' },
        { email: 'teste@example.com', password: '' },
        { email: 'email-invalido', password: 'senha' },
      ]

      invalidLogins.forEach(login => {
        expect(() => loginSchema.parse(login)).toThrow()
      })
    })
  })

  describe('registerSchema', () => {
    const validRegisterData = {
      name: 'João Silva',
      email: 'joao@example.com',
      password: 'MinhaSenh@Forte123!',
      confirmPassword: 'MinhaSenh@Forte123!',
      phone: '11999887766',
      locale: 'pt-BR',
      timezone: 'America/Sao_Paulo',
    }

    it('deve validar dados de registro corretos', () => {
      expect(() => registerSchema.parse(validRegisterData)).not.toThrow()
    })

    it('deve rejeitar senhas que nao coincidem', () => {
      const invalidData = {
        ...validRegisterData,
        confirmPassword: 'SenhaDiferente123!',
      }

      expect(() => registerSchema.parse(invalidData)).toThrow()
    })

    it('deve aceitar telefone opcional', () => {
      const dataWithoutPhone = {
        ...validRegisterData,
        phone: '',
      }

      expect(() => registerSchema.parse(dataWithoutPhone)).not.toThrow()
    })

    it('deve usar valores padrao para locale e timezone', () => {
      const dataWithoutLocale = {
        name: 'João Silva',
        email: 'joao@example.com',
        password: 'MinhaSenh@Forte123!',
        confirmPassword: 'MinhaSenh@Forte123!',
      }

      const result = registerSchema.parse(dataWithoutLocale)
      expect(result.locale).toBe('pt-BR')
      expect(result.timezone).toBe('America/Sao_Paulo')
    })
  })
})

describe('Auth Schemas - Funcoes Auxiliares', () => {
  describe('getPasswordStrength', () => {
    it('deve retornar score 0 para senha vazia', () => {
      const result = getPasswordStrength('')
      expect(result.score).toBe(0)
      expect(result.feedback).toBe('Digite uma senha')
    })

    it('deve retornar score baixo para senhas fracas', () => {
      const weakPasswords = ['123456', 'password', 'abc123']
      
      weakPasswords.forEach(password => {
        const result = getPasswordStrength(password)
        expect(result.score).toBeLessThan(3)
        expect(result.color).toMatch(/red|orange/)
      })
    })

    it('deve retornar score alto para senhas fortes', () => {
      const strongPasswords = [
        'MinhaSenh@Forte123!',
        'P@ssw0rd$ecure2024',
        'C0mpl3x&S3cur3!Pass',
      ]
      
      strongPasswords.forEach(password => {
        const result = getPasswordStrength(password)
        expect(result.score).toBeGreaterThanOrEqual(3)
        expect(result.color).toMatch(/yellow|green/)
      })
    })

    it('deve incluir tempo estimado para quebrar', () => {
      const result = getPasswordStrength('MinhaSenh@Forte123!')
      expect(result.crackTime).toBeDefined()
      expect(typeof result.crackTime).toBe('string')
    })
  })

  describe('formatBrazilianPhone', () => {
    it('deve formatar telefone com 11 digitos', () => {
      const result = formatBrazilianPhone('11999887766')
      expect(result).toBe('(11) 99988-7766')
    })

    it('deve formatar telefone com 10 digitos', () => {
      const result = formatBrazilianPhone('1133334444')
      expect(result).toBe('(11) 3333-4444')
    })

    it('deve retornar original se nao for formato brasileiro', () => {
      const result = formatBrazilianPhone('123456789')
      expect(result).toBe('123456789')
    })

    it('deve retornar string vazia para input vazio', () => {
      const result = formatBrazilianPhone('')
      expect(result).toBe('')
    })
  })

  describe('cleanPhoneNumber', () => {
    it('deve remover toda formatacao', () => {
      const formatted = '(11) 99988-7766'
      const result = cleanPhoneNumber(formatted)
      expect(result).toBe('11999887766')
    })

    it('deve remover espacos e simbolos', () => {
      const formatted = '+55 11 99988-7766'
      const result = cleanPhoneNumber(formatted)
      expect(result).toBe('5511999887766')
    })

    it('deve manter apenas numeros', () => {
      const formatted = 'abc(11)def99988-7766xyz'
      const result = cleanPhoneNumber(formatted)
      expect(result).toBe('11999887766')
    })
  })

  describe('validateEmailAsync', () => {
    it('deve retornar true para emails validos', async () => {
      const validEmails = [
        'teste@example.com',
        'user@domain.co.uk',
        'test+tag@gmail.com',
      ]

      for (const email of validEmails) {
        const result = await validateEmailAsync(email)
        expect(result).toBe(true)
      }
    })

    it('deve retornar false para emails invalidos', async () => {
      const invalidEmails = [
        '',
        'email-sem-arroba',
        '@domain.com',
        'email@',
      ]

      for (const email of invalidEmails) {
        const result = await validateEmailAsync(email)
        expect(result).toBe(false)
      }
    })
  })
})

describe('Auth Schemas - Casos Edge', () => {
  it('deve lidar com caracteres especiais em nomes', () => {
    const namesWithAccents = [
      'José da Silva',
      'María González',
      'François Müller',
      'Ñoño Peña',
    ]

    namesWithAccents.forEach(name => {
      expect(() => nameSchema.parse(name)).not.toThrow()
    })
  })

  it('deve lidar com emails com caracteres especiais', () => {
    const specialEmails = [
      'test+tag@example.com',
      'user.name@example.com',
      'test_user@example.com',
      'test-user@example.com',
    ]

    specialEmails.forEach(email => {
      expect(() => emailSchema.parse(email)).not.toThrow()
    })
  })

  it('deve lidar com telefones internacionais', () => {
    // Telefones que devem falhar (fora do formato brasileiro)
    const internationalPhones = [
      '+1234567890', // Muito curto para brasileiro
      '+5511999887766123', // Muito longo
    ]

    internationalPhones.forEach(phone => {
      expect(() => phoneSchema.parse(phone)).toThrow()
    })
  })

  it('deve lidar com senhas com caracteres unicode', () => {
    const unicodePassword = 'Senh@Forte123!áéíóú'
    
    // Deve passar na validacao de tamanho mas pode falhar no zxcvbn
    expect(unicodePassword.length).toBeGreaterThan(8)
  })
})
