-- =====================================================================
-- Staff accounts. Run these in the Supabase SQL Editor, one step at a time.
-- =====================================================================

-- STEP 1. Make the first manager.
-- First create the account: Supabase dashboard > Authentication > Users > Add user > Create new user
-- (tick "Auto Confirm User"). Then run this with the same email:
update public.profiles set role = 'manager', full_name = 'Hotel Manager' where lower(email) = lower('manager@your-email.com');

-- STEP 2. Add each staff member the same way (create the user, then give the role).
-- Roles: reception, restaurant, spa, gym, events, manager
update public.profiles set role = 'reception', full_name = 'Reception' where lower(email) = lower('reception@your-email.com');
update public.profiles set role = 'restaurant', full_name = 'Restaurant' where lower(email) = lower('restaurant@your-email.com');
update public.profiles set role = 'spa', full_name = 'Spa and Salon' where lower(email) = lower('spa@your-email.com');
update public.profiles set role = 'gym', full_name = 'Gym reception' where lower(email) = lower('gym@your-email.com');
update public.profiles set role = 'events', full_name = 'Events team' where lower(email) = lower('events@your-email.com');

-- Check who has access:
select email, role, full_name from public.profiles where role <> 'guest' order by role, email;

-- Take access away (person becomes an ordinary guest):
-- update public.profiles set role = 'guest' where lower(email) = lower('someone@example.com');
