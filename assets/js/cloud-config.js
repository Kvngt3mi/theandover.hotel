/* Supabase connection. Leave enabled:false to run the site as a self-contained demo (data stays in the visitor's browser).
   To go live, create a Supabase project (see docs/SETUP-GITHUB-SUPABASE.md), paste the two values below and set enabled:true.
   Both values are PUBLIC by design: the "anon" key only opens what the database access rules allow.
   NEVER paste the "service_role" key here or anywhere in this repository. */
window.ANDOVER_CLOUD = {
  enabled: true,
  url: 'https://guuadctysipfhlqprqvc.supabase.co',
  anonKey: 'sb_publishable_NB9ba1UBnh5lu7xQ290bzw_RXr1vUmY',
  library: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'
};
