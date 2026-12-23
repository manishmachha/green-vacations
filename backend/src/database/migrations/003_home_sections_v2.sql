-- Two more reusable home page sections: customer testimonials and a "how it works" strip.
ALTER TABLE cms_sections MODIFY section_type ENUM('hero', 'featured_products', 'trending_destinations', 'popular_tours', 'recommended', 'offers', 'collection', 'categories', 'featured_itineraries', 'promo_banner', 'why_choose_us', 'testimonials', 'how_it_works') NOT NULL;
