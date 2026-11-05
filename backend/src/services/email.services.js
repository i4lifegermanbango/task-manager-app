const nodemailer = require("nodemailer");

const enviarCorreo = async (destinatario, asunto, mensaje) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: destinatario,
      subject: asunto,
      text: mensaje,
    };

    await transporter.sendMail(mailOptions);

    console.log("Correo enviado correctamente");
  } catch (error) {
    console.error("Error al enviar correo:", error);
  }
};

module.exports = enviarCorreo;
