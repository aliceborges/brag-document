import { SignIn } from '@clerk/clerk-react'
import { Trophy } from 'lucide-react'

function Login() {
  return (
    <div className="w-full max-w-md mx-auto">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent mb-4">
          <Trophy className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Brag Document</h1>
        <p className="text-foreground-secondary">
          Documente suas conquistas profissionais com inteligência
        </p>
      </div>
      
      {/* Clerk SignIn */}
      <div className="bg-background-secondary border border-border rounded-2xl p-2">
        <SignIn 
          routing="path"
          path="/login"
          redirectUrl="/"
          appearance={{
            elements: {
              rootBox: 'w-full',
              card: 'bg-transparent shadow-none',
              headerTitle: 'text-foreground',
              headerSubtitle: 'text-foreground-secondary',
              socialButtonsBlockButton: 'bg-background-tertiary border-border hover:bg-border-hover',
              socialButtonsBlockButtonText: 'text-foreground',
              dividerLine: 'bg-border',
              dividerText: 'text-foreground-tertiary',
              formFieldLabel: 'text-foreground-secondary',
              formFieldInput: 'bg-background-tertiary border-border text-foreground',
              formFieldInputPlaceholder: 'text-foreground-tertiary',
              formButtonPrimary: 'bg-primary hover:bg-primary-hover',
              footerActionText: 'text-foreground-secondary',
              footerActionLink: 'text-primary hover:text-primary-hover',
            },
          }}
        />
      </div>
      
      {/* Features */}
      <div className="mt-8 grid grid-cols-3 gap-4 text-center">
        <div>
          <div className="text-2xl font-bold text-primary">IA</div>
          <div className="text-xs text-foreground-tertiary">Classificação automática</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-accent">+</div>
          <div className="text-xs text-foreground-tertiary">Métricas em tempo real</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-foreground">PDF</div>
          <div className="text-xs text-foreground-tertiary">Exportação futura</div>
        </div>
      </div>
    </div>
  )
}

export default Login
