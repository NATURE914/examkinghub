import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db.js";
import { openAPI } from "better-auth/plugins"


export const auth = betterAuth({
    user: {
        additionalFields: {
            role: { type: ["user", "admin"], required: false, defaultValue: "user", input: false },
        },
    },
    database: prismaAdapter(db, {
        provider: "mongodb",
    }),
    emailAndPassword: {
        enabled: true,
      },
      socialProviders: {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
  },
  plugins: [
    openAPI({ disableDefaultReference: true }),
  ],

});