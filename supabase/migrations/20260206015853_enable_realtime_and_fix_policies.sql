-- Enable Realtime for rooms and messages tables
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Drop existing policies if they exist (to recreate them properly)
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Anyone can view rooms" ON rooms;
DROP POLICY IF EXISTS "Authenticated users can create rooms" ON rooms;
DROP POLICY IF EXISTS "Room creators can update their rooms" ON rooms;
DROP POLICY IF EXISTS "Room creators can delete their rooms" ON rooms;
DROP POLICY IF EXISTS "Anyone can view room members" ON room_members;
DROP POLICY IF EXISTS "Authenticated users can join rooms" ON room_members;
DROP POLICY IF EXISTS "Users can update own membership" ON room_members;
DROP POLICY IF EXISTS "Users can leave rooms" ON room_members;
DROP POLICY IF EXISTS "Room members can view messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users can send messages" ON messages;
DROP POLICY IF EXISTS "Users can view own progress" ON reading_progress;
DROP POLICY IF EXISTS "Users can insert own progress" ON reading_progress;
DROP POLICY IF EXISTS "Users can update own progress" ON reading_progress;

-- ============================================
-- PROFILES POLICIES
-- ============================================
CREATE POLICY "Anyone can view profiles"
ON profiles FOR SELECT
TO public
USING (true);

CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================
-- ROOMS POLICIES
-- ============================================
CREATE POLICY "Anyone can view rooms"
ON rooms FOR SELECT
TO public
USING (true);

CREATE POLICY "Authenticated users can create rooms"
ON rooms FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Presenters and creators can update rooms"
ON rooms FOR UPDATE
TO authenticated
USING (auth.uid() = creator_id OR auth.uid() = current_presenter_id);

CREATE POLICY "Room creators can delete rooms"
ON rooms FOR DELETE
TO authenticated
USING (auth.uid() = creator_id);

-- ============================================
-- ROOM MEMBERS POLICIES
-- ============================================
CREATE POLICY "Anyone can view room members"
ON room_members FOR SELECT
TO public
USING (true);

CREATE POLICY "Authenticated users can join rooms"
ON room_members FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own membership"
ON room_members FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can leave rooms"
ON room_members FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================
-- MESSAGES POLICIES
-- ============================================
CREATE POLICY "Anyone can view messages"
ON messages FOR SELECT
TO public
USING (true);

CREATE POLICY "Authenticated users can send messages"
ON messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- ============================================
-- READING PROGRESS POLICIES
-- ============================================
CREATE POLICY "Anyone can view reading progress"
ON reading_progress FOR SELECT
TO public
USING (true);

CREATE POLICY "Users can insert own progress"
ON reading_progress FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
ON reading_progress FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);
