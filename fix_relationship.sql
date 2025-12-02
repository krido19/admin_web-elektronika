-- Fix the relationship between access_codes and profiles
-- Previously it referenced auth.users, which makes it hard for the API to join with profiles.

ALTER TABLE access_codes
DROP CONSTRAINT if exists access_codes_used_by_fkey;

ALTER TABLE access_codes
ADD CONSTRAINT access_codes_used_by_fkey
FOREIGN KEY (used_by)
REFERENCES profiles(id);

-- Also fix created_by just in case we want to join that too later
ALTER TABLE access_codes
DROP CONSTRAINT if exists access_codes_created_by_fkey;

ALTER TABLE access_codes
ADD CONSTRAINT access_codes_created_by_fkey
FOREIGN KEY (created_by)
REFERENCES profiles(id);
