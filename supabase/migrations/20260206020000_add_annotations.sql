-- Page Annotations: Comments/highlights attached to page numbers
CREATE TABLE IF NOT EXISTS page_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL,
  annotation_type TEXT DEFAULT 'comment' CHECK (annotation_type IN ('comment', 'highlight', 'note')),
  color TEXT DEFAULT '#FFEB3B',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE page_annotations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for page_annotations
CREATE POLICY "Room members can view annotations" ON page_annotations FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create annotations" ON page_annotations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own annotations" ON page_annotations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own annotations" ON page_annotations FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_annotations_room_page ON page_annotations(room_id, page_number);
CREATE INDEX IF NOT EXISTS idx_annotations_user ON page_annotations(user_id);

-- Enable realtime for annotations and room_members
ALTER PUBLICATION supabase_realtime ADD TABLE page_annotations;
ALTER PUBLICATION supabase_realtime ADD TABLE room_members;
