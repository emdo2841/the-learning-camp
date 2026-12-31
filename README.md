# the-learning-camp

## Website email

Newsletter signups are saved as Resend contacts. Contact, partnership, and volunteer forms send their messages through the server-side `/api/contact` route, which uses `RESEND_API_KEY` and `EMAIL_FROM`. The visitor's email is set as the reply-to address.

`EMAIL_FROM` must be a sender address verified in Resend. Contact messages go to `CONTACT_TO_EMAIL` when it is configured; otherwise they go to `innocent@karatulearning.org`. Set the same server environment variables locally in `.env` and in the deployment environment.
