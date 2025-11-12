
const brevo = require('@getbrevo/brevo')
const { env } = require('~/config/environment')


const apiInstance = new brevo.TransactionalEmailsApi({
  apiKey: env.BREVO_API_KEY
})

const sendEmail = async (toEmail, customSubject, htmlContent) => {
  const sendSmtpEmail = new brevo.SendSmtpEmail({
    sender: {
      email: env.ADMIN_EMAIL_ADDRESS,
      name: env.ADMIN_EMAIL_NAME
    },
    to: [{ email: toEmail }],
    subject: customSubject,
    htmlContent
  })

  try {
    const response = await apiInstance.sendTransacEmail(sendSmtpEmail)
    console.log(' Email sent successfully:', response)
    return response
  } catch (error) {
    console.error(' Error sending email:', error.message)
    throw error
  }
}

exports = { BrevoProvider: { sendEmail } }
