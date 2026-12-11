import "dotenv/config";
import nodemailer from "nodemailer";

const sendEmail = async ({ to, subject, text, html }) => {
  // Check required environment variables
  const requiredEnvVars = [
    "EMAIL_HOST",
    "EMAIL_PORT",
    "EMAIL_USER",
    "EMAIL_PASS",
  ];

  const missingEnvVars = requiredEnvVars.filter(
    (key) => !process.env[key]
  );

  if (missingEnvVars.length > 0) {
    throw new Error(
      `Missing email environment variables: ${missingEnvVars.join(", ")}`
    );
  }

  const port = Number(process.env.EMAIL_PORT);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("EMAIL_PORT must be a valid port number");
  }

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    text,
    html,
  });
};

export { sendEmail };
