-- Allow members to edit their own eligibility passport fields without exposing role changes.
GRANT UPDATE (full_name, country, languages, skills, experience, work_preferences)
ON TABLE public.profiles TO authenticated;
