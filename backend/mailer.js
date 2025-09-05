// mailer.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'Gmail', // You can also use 'Yahoo', 'Outlook', etc.
  auth: {
    user: 'your_email@gmail.com',      // Your email
    pass: 'your_app_password_here',     // App Password (not normal password!)
  },
});

const sendMail = async (to, subject, text, html = '') => {
  try {
    const mailOptions = {
      from: 'your_email@gmail.com',
      to,
      subject,
      text,
      html,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};

module.exports = sendMail;
