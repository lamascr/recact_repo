CREATE TABLE product_qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL,
    qr_code_data TEXT NOT NULL,
    qr_code_image TEXT,
    barcode_data VARCHAR(100),
    barcode_image TEXT,
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    generated_by UUID,
    print_count INTEGER DEFAULT 0,
    last_printed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);