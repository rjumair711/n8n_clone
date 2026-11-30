import { connection } from 'next/server'
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form'
import { getSupportEmail } from '@/lib/support'

const ForgotPassword = async () => {
  // Read when the page is asked for, not when the app is built
  await connection()

  return (
    <div>
      <ForgotPasswordForm
        emailAvailable={!!process.env.RESEND_API_KEY}
        supportEmail={getSupportEmail()}
      />
    </div>
  )
}

export default ForgotPassword
