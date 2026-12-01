# Maths Mock Test Platform (Next.js + Supabase)

## Set up (about 20 minutes)
1. Create a free project at supabase.com.
2. In Supabase: SQL Editor -> run `supabase/schema.sql`, then run `supabase/schema_v2.sql` (in that order; v2 adds timing, topics, leaderboard).
3. Supabase -> Project Settings -> API: copy the Project URL and the `anon` public key.
4. Locally: `cp .env.example .env.local`, paste both values, then `npm install` and `npm run dev` (http://localhost:3000).
5. Sign up on the site. Then in the SQL Editor run, with your email:
   `update profiles set role='admin' where id=(select id from auth.users where email='YOU@EXAMPLE.COM');`
6. Open /admin and import `tifr_gs_2023_math.json` (or your own questions).

## Deploy
Push this folder to GitHub, import it on vercel.com, add the same two environment variables, deploy.
In Supabase -> Authentication -> URL Configuration, set Site URL to your Vercel link and add `https://YOUR-SITE/reset` under Redirect URLs (needed for password reset emails).

## Question JSON
[{"part":"B","q":"Text with $LaTeX$","options":["a","b","c","d"],"answer":[1],"topic":"Linear Algebra","sol":"optional","marks":3.5,"neg":0.875}]
`answer` = list of correct option numbers (0 = first). More than one number = multiple-correct.
If `marks`/`neg` are omitted: Part A 2/0.5, Part B 3.5/0.875, Part C 5/0.

## Security notes
Answers live in a table students cannot read; scoring runs on the server (`submit_attempt`).
Only users with role 'admin' can create or edit tests.

## Notes
- The timer is enforced on the server: refreshing resumes the same attempt. Submissions after the limit (+90 s grace) are saved but excluded from the leaderboard.
- Leaderboard shows the name students enter at sign up.
- Weak areas on /analysis use the `topic` field of each question.
- Reset emails use Supabase's built-in mailer (limited volume); add your own SMTP in Supabase for many students.
