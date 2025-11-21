CREATE TABLE valve_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    valve_id UUID,
    image_url TEXT NOT NULL,
    original_filename VARCHAR(255),
    file_size INTEGER,
    image_width INTEGER,
    image_height INTEGER,
    analysis_status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);