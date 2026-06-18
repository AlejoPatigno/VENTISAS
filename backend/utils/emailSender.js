const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_PORT === '465', // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
});

/**
 * Sends a satisfaction survey email to the client.
 * @param {Object} reporte - The report object from the database.
 */
async function sendSatisfactionSurvey(reporte) {
    if (!reporte.cliente_email) {
        console.warn(`No email provided for report ${reporte.numero_reporte}, skipping email.`);
        return;
    }

    // Read Google Form URL from .env, fallback to a placeholder if not set
    const googleFormUrl = process.env.GOOGLE_FORM_URL || "https://forms.gle/VENTI_SATISFACTION_SURVEY";

    const mailOptions = {
        from: `"Venti S.A.S - Servicio Técnico" <${process.env.EMAIL_USER}>`,
        to: reporte.cliente_email,
        subject: `Encuesta de Satisfacción - Reporte ${reporte.numero_reporte}`,
        html: `
            <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 10px; overflow: hidden;">
                <div style="background-color: #002B5C; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0; font-size: 24px;">Venti S.A.S</h1>
                    <p style="margin: 5px 0 0;">Servicio Técnico Especializado</p>
                </div>
                <div style="padding: 30px;">
                    <h2 style="color: #002B5C;">¡Hola, ${reporte.cliente}!</h2>
                    <p>Gracias por confiar en <strong>Venti S.A.S</strong> para su servicio técnico. Para nosotros es muy importante conocer su opinión sobre el trabajo realizado.</p>
                    
                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="margin-top: 0;"><strong>Detalles del Servicio:</strong></p>
                        <ul style="list-style: none; padding: 0;">
                            <li><strong>Reporte N°:</strong> ${reporte.numero_reporte}</li>
                            <li><strong>Fecha:</strong> ${new Date(reporte.fecha).toLocaleDateString()}</li>
                            <li><strong>Equipo:</strong> ${reporte.tipo_equipo}</li>
                        </ul>
                    </div>

                    <p>Sus observaciones registradas:</p>
                    <blockquote style="border-left: 4px solid #002B5C; padding-left: 15px; font-style: italic; color: #555;">
                        "${reporte.observaciones || 'Sin observaciones adicionales'}"
                    </blockquote>

                    <p>Por favor, tómese un minuto para completar nuestra encuesta de satisfacción haciendo clic en el siguiente botón:</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${googleFormUrl}" style="background-color: #002B5C; color: white; padding: 15px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Completar Encuesta</a>
                    </div>

                    <p style="font-size: 14px; color: #666;">Si el botón no funciona, puede copiar y pegar el siguiente enlace en su navegador:<br>
                    <a href="${googleFormUrl}">${googleFormUrl}</a></p>
                </div>
                <div style="background-color: #f1f1f1; padding: 15px; text-align: center; font-size: 12px; color: #888;">
                    Este es un correo automático, por favor no responda a este mensaje.<br>
                    &copy; 2024 Venti S.A.S - Todos los derechos reservados.
                </div>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: ' + info.response);
        return info;
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
}

module.exports = { sendSatisfactionSurvey };
