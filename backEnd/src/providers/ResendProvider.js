import { Resend } from 'resend';
import { env } from '~/config/environment';

const resendClient = new Resend(env.RESEND_API_KEY);

export const ResendProvider = {
  sendEmail: async (toEmail, subject, htmlContent) => {
    if (!env.ADMIN_EMAIL_ADDRESS || !env.ADMIN_EMAIL_NAME) {
      throw new Error('Missing ADMIN_EMAIL configuration');
    }
    if (!env.RESEND_API_KEY) {
      throw new Error('Missing RESEND_API_KEY');
    }

    try {
      const response = await resendClient.emails.send({
        from: `${env.ADMIN_EMAIL_NAME} <${env.ADMIN_EMAIL_ADDRESS}>`,
        to: [toEmail],
        subject,
        html: htmlContent
      });
      return response;
    } catch (error) {
      throw error;
    }
  }
};

