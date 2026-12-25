// import nodemailer from "nodemailer";
// import { env } from "./env";

// export const mailer = nodemailer.createTransport({
//   host: env.SMTP_HOST,
//   port: env.SMTP_PORT,
//   secure: env.SMTP_PORT === 465, // true only for port 465
//   auth: {
//     user: env.SMTP_USER,
//     pass: env.SMTP_PASS,
//   },
// });

import { Resend } from "resend";
import { env } from "./env";

export const mailer = new Resend(env.RESEND_API_KEY);
