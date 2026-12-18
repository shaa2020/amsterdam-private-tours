-- =============================================================================
-- AMSTERDAM PRIVATE DAY TOURS — starter content
-- Run ONCE on the new Amsterdam database, after the schema exists.
--   Lovable: open the project chat and ask "Run supabase/seed/amsterdam-seed.sql
--            on the database", or paste it into Cloud → Database → SQL editor.
-- Safe guard: it refuses to run on a database that already has bookings
-- (so it can never touch the live Lisbon database).
-- Prices are per group (1–6 guests) and are STARTING SUGGESTIONS:
-- review them in Admin → Tours. Replace the business name below with yours.
-- =============================================================================
DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.bookings LIMIT 1) THEN
    RAISE EXCEPTION 'This database already has bookings — Amsterdam seed not applied.';
  END IF;
END
$guard$;

BEGIN;

-- Clear Lisbon starter rows that older migrations insert on a fresh database.
DELETE FROM public.tour_meetup_points;
DELETE FROM public.tour_options;
DELETE FROM public.tours;
DELETE FROM public.meetup_points;
DELETE FROM public.faqs;
DELETE FROM public.custom_tour_components;
DELETE FROM public.destinations;
DELETE FROM public.business_knowledge;
DELETE FROM public.travel_categories WHERE NOT EXISTS (SELECT 1 FROM public.travel_guides g WHERE g.category_id = travel_categories.id);

-- Business settings (edit later in Admin → Settings)
INSERT INTO public.site_settings (id, brand_name) VALUES (true, 'Amsterdam Private Tours') ON CONFLICT (id) DO NOTHING;
UPDATE public.site_settings SET
  brand_name = 'Amsterdam Private Tours',
  city = 'Amsterdam',
  country = 'Netherlands',
  address_line1 = 'Prins Hendrikkade 1',
  address_line2 = '1012 JD Amsterdam, Netherlands',
  contact_email = NULL,
  contact_phone = NULL,
  whatsapp_phone = NULL,
  footer_legal = NULL,
  google_review_url = NULL,
  hero_image_url = NULL,
  about_image_url = NULL,
  hero_slides = '[]'::jsonb,
  hotel_pickup_fee_cents = 0,
  custom_tour_title = 'Design Your Private Day Tour',
  exit_popup_headline = 'Before you go: see the windmills with your own driver',
  offer_bar_enabled = false,
  promo_banner_enabled = false,
  exit_popup_enabled = false
WHERE id = true;

INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('zaanse-schans-windmills-private', 'Zaanse Schans Windmills', 'Windmills & Countryside', 'countryside', '4 Hours', 240, 'Half day · windmills, clogs & cheese', 'A private half day at the working windmills of Zaanse Schans, twenty-five minutes north of Amsterdam. Climb inside a windmill, watch clogs being carved and taste Dutch cheese, then drive back through the Waterland polders. One price for your whole group of up to 6.', '["Working windmills on the river Zaan", "Clog workshop and cheese farm", "Waterland polders on the way back", "Hotel pick-up included"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Your driver-guide collects you in central Amsterdam."}, {"time": "00:30", "title": "Zaanse Schans", "detail": "Windmills, the clog workshop and the cheese farm, at your own pace."}, {"time": "03:15", "title": "Waterland", "detail": "A short drive through the polders and past the old dykes."}, {"time": "04:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Windmill and museum entry", "Lunch", "Gratuities"]'::jsonb, true, true, 10, false, 'Zaanse Schans Windmills | Private Tour from Amsterdam', 'A private half day at the working windmills of Zaanse Schans, twenty-five minutes north of Amsterdam. Climb inside a windmill, watch clogs being carved and', 'zaanse schans windmills', 'Zaanse Schans Windmills — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 240, 'Half day (4 hours)', 240, 'most_popular', false, false, 0, NULL FROM public.tours WHERE slug = 'zaanse-schans-windmills-private';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('windmills-volendam-marken-day', 'Windmills, Volendam & Marken', 'Windmills & Countryside', 'countryside', 'Full Day', 420, 'Full day · the Dutch countryside in one trip', 'The classic Dutch day out, privately. Start at the Zaanse Schans windmills, have lunch on the harbour in Volendam, then cross to Marken and its green wooden houses on the old Zuiderzee. Your driver-guide plans the day around you, and one price covers your group of up to 6.', '["Zaanse Schans windmills", "Volendam harbour and lunch stop", "Marken''s wooden houses and lighthouse", "Edam on request"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Central Amsterdam."}, {"time": "00:30", "title": "Zaanse Schans", "detail": "Windmills, clogs and cheese."}, {"time": "03:00", "title": "Volendam", "detail": "Harbour walk and lunch."}, {"time": "05:00", "title": "Marken", "detail": "Wooden houses and the lighthouse."}, {"time": "06:30", "title": "Waterland", "detail": "Back through the polders."}, {"time": "07:30", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Entry tickets", "Lunch", "Gratuities"]'::jsonb, true, true, 20, false, 'Windmills, Volendam & Marken | Private Tour from Amsterdam', 'The classic Dutch day out, privately. Start at the Zaanse Schans windmills, have lunch on the harbour in Volendam, then cross to Marken and its green woode', 'windmills, volendam & marken', 'Windmills, Volendam & Marken — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 450, 'Full day (7–8 hours)', 420, 'recommended', true, false, 0, NULL FROM public.tours WHERE slug = 'windmills-volendam-marken-day';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('keukenhof-tulip-fields-private', 'Keukenhof & the Tulip Fields', 'Tulip Season', 'keukenhof', '5 Hours', 290, 'Spring only · mid-March to mid-May', 'Keukenhof''s seven million bulbs and the striped flower fields around Lisse, with a driver who knows the quiet back roads. Pick-up is timed to your Keukenhof entry slot, and you stop at the fields whenever you want a photo. One price for your group of up to 6.', '["Keukenhof gardens", "The bulb fields around Lisse", "Photo stops on the flower route", "Pick-up timed to your entry slot"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Timed to your Keukenhof ticket."}, {"time": "00:45", "title": "Keukenhof", "detail": "Free time in the gardens."}, {"time": "03:30", "title": "Bulb fields", "detail": "Back roads through the flower fields."}, {"time": "05:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Keukenhof tickets (book online)", "Lunch", "Gratuities"]'::jsonb, true, true, 30, false, 'Keukenhof & the Tulip Fields | Private Tour from Amsterdam', 'Keukenhof''s seven million bulbs and the striped flower fields around Lisse, with a driver who knows the quiet back roads. Pick-up is timed to your Keukenho', 'keukenhof & the tulip fields', 'Keukenhof & the Tulip Fields — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 300, '5 hours', 290, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'keukenhof-tulip-fields-private';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('giethoorn-private-day-trip', 'Giethoorn Day Trip', 'Windmills & Countryside', 'countryside', 'Full Day', 520, 'Full day · the village without roads', 'Giethoorn has canals instead of streets, thatched farmhouses and wooden footbridges. Your driver-guide takes you there in comfort, you explore by whisper boat or on foot, and the drive home crosses the Afsluitdijk polders or the old Zuiderzee towns. One price for your group of up to 6.', '["Giethoorn''s canals and thatched farmhouses", "Optional whisper-boat ride", "Lunch in the village", "A stop at a Zuiderzee town on the way"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Central Amsterdam."}, {"time": "01:45", "title": "Giethoorn", "detail": "Explore on foot or by boat, and lunch."}, {"time": "05:30", "title": "Return drive", "detail": "With a stop on the way if you like."}, {"time": "09:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Boat rental", "Lunch", "Gratuities"]'::jsonb, false, true, 40, false, 'Giethoorn Day Trip | Private Tour from Amsterdam', 'Giethoorn has canals instead of streets, thatched farmhouses and wooden footbridges. Your driver-guide takes you there in comfort, you explore by whisper b', 'giethoorn day trip', 'Giethoorn Day Trip — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 540, 'Full day (9 hours)', 520, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'giethoorn-private-day-trip';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('delft-the-hague-private-day-trip', 'Delft & The Hague', 'Dutch Cities', 'cities', 'Full Day', 460, 'Full day · Delft Blue, Vermeer & the North Sea', 'Delft''s canals, market square and Delft Blue pottery in the morning, then The Hague: the Binnenhof, the Mauritshuis with Vermeer''s Girl with a Pearl Earring, and the beach at Scheveningen. One price for your group of up to 6.', '["Delft market square and canals", "Royal Delft pottery", "The Hague and the Binnenhof", "Scheveningen beach"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Central Amsterdam."}, {"time": "01:00", "title": "Delft", "detail": "Old town, Nieuwe Kerk and Delft Blue."}, {"time": "04:00", "title": "The Hague", "detail": "Binnenhof and the Mauritshuis."}, {"time": "06:00", "title": "Scheveningen", "detail": "The North Sea and the pier."}, {"time": "08:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Museum tickets", "Lunch", "Gratuities"]'::jsonb, false, true, 50, false, 'Delft & The Hague | Private Tour from Amsterdam', 'Delft''s canals, market square and Delft Blue pottery in the morning, then The Hague: the Binnenhof, the Mauritshuis with Vermeer''s Girl with a Pearl Earrin', 'delft & the hague', 'Delft & The Hague — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 480, 'Full day (8 hours)', 460, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'delft-the-hague-private-day-trip';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('kinderdijk-rotterdam-private-day-trip', 'Kinderdijk & Rotterdam', 'Dutch Cities', 'cities', 'Full Day', 460, 'Full day · 19 windmills and modern Rotterdam', 'The nineteen 18th-century windmills of Kinderdijk, a UNESCO site in the polders, then Rotterdam''s bold architecture: the Cube Houses, the Markthal and the Erasmus Bridge. One price for your group of up to 6.', '["Kinderdijk windmills (UNESCO)", "Rotterdam Cube Houses", "Markthal food hall", "Erasmus Bridge"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Central Amsterdam."}, {"time": "01:15", "title": "Kinderdijk", "detail": "Windmills and the polder walk."}, {"time": "04:00", "title": "Rotterdam", "detail": "Markthal, Cube Houses and the waterfront."}, {"time": "08:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Kinderdijk entry", "Lunch", "Gratuities"]'::jsonb, false, true, 60, false, 'Kinderdijk & Rotterdam | Private Tour from Amsterdam', 'The nineteen 18th-century windmills of Kinderdijk, a UNESCO site in the polders, then Rotterdam''s bold architecture: the Cube Houses, the Markthal and the ', 'kinderdijk & rotterdam', 'Kinderdijk & Rotterdam — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 480, 'Full day (8 hours)', 460, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'kinderdijk-rotterdam-private-day-trip';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('amsterdam-highlights-by-car', 'Amsterdam Highlights by Car', 'Amsterdam City Tours', 'city', '3 Hours', 190, '3 hours · the city in comfort', 'An easy first look at Amsterdam: the canal ring, the Museum Quarter, the Amstel and the Magere Brug, the docklands and the view from Amsterdam Noord. The old centre has car-free streets, so your driver drops you for short walks where a car can''t go. One price for your group of up to 6.', '["Canal ring and the Golden Bend", "Rijksmuseum and Museumplein", "Magere Brug on the Amstel", "Short walks where cars can''t go"]'::jsonb, '[{"time": "00:00", "title": "Hotel pick-up", "detail": "Central Amsterdam."}, {"time": "00:20", "title": "Museum Quarter", "detail": "Rijksmuseum and Museumplein."}, {"time": "01:00", "title": "Amstel", "detail": "The Magere Brug and the Amstel river."}, {"time": "01:45", "title": "Docklands & Noord", "detail": "Modern Amsterdam and the IJ."}, {"time": "03:00", "title": "End", "detail": "Drop-off at your hotel."}]'::jsonb, '["Private car or van with your own driver-guide", "Hotel pick-up & drop-off in central Amsterdam", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Museum tickets", "Gratuities"]'::jsonb, false, true, 70, false, 'Amsterdam Highlights by Car | Private Tour from Amsterdam', 'An easy first look at Amsterdam: the canal ring, the Museum Quarter, the Amstel and the Magere Brug, the docklands and the view from Amsterdam Noord. The o', 'amsterdam highlights by car', 'Amsterdam Highlights by Car — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 180, '3 hours', 190, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'amsterdam-highlights-by-car';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('amsterdam-cruise-shore-excursion', 'Cruise Shore Excursion: Windmills & Volendam', 'Cruise Shore Excursions', 'cruise', '5 Hours', 320, 'From the terminal and back in time', 'A private shore excursion from Passenger Terminal Amsterdam to the Zaanse Schans windmills and the harbour of Volendam, planned backwards from your all-aboard time. One price for your group of up to 6.', '["Pick-up at the cruise terminal", "Zaanse Schans windmills", "Volendam harbour", "Back before all-aboard"]'::jsonb, '[{"time": "00:00", "title": "Terminal pick-up", "detail": "Passenger Terminal Amsterdam."}, {"time": "00:30", "title": "Zaanse Schans", "detail": "Windmills, clogs and cheese."}, {"time": "02:45", "title": "Volendam", "detail": "Harbour walk."}, {"time": "05:00", "title": "End", "detail": "Back at the terminal."}]'::jsonb, '["Private car or van with your own driver-guide", "Terminal pick-up & drop-off", "Fuel, tolls & parking", "Bottled water"]'::jsonb, '["Entry tickets", "Lunch", "Gratuities"]'::jsonb, false, true, 80, false, 'Cruise Shore Excursion: Windmills & Volendam | Private Tour from Amsterdam', 'A private shore excursion from Passenger Terminal Amsterdam to the Zaanse Schans windmills and the harbour of Volendam, planned backwards from your all-abo', 'cruise shore excursion: windmills & volendam', 'Cruise Shore Excursion: Windmills & Volendam — private day tour from Amsterdam');
INSERT INTO public.tour_options (tour_id, duration_minutes, duration_label, price, badge, is_recommended, is_best_value, sort_order, short_description)
SELECT id, 300, '5 hours', 320, 'none', false, false, 0, NULL FROM public.tours WHERE slug = 'amsterdam-cruise-shore-excursion';
INSERT INTO public.tours (slug, title, category, category_slug, duration, price_from, tagline, description, highlights, itinerary, included, not_included, featured, published, sort_order, per_person_pricing, seo_title, meta_description, primary_keyword, image_alt)
VALUES ('schiphol-airport-transfer', 'Schiphol Airport Private Transfer', 'Airport Transfers', 'airport', '30–45 Minutes', 85, 'Door to door, one price per group', 'Private transfer between Schiphol Airport and your hotel in central Amsterdam. Your driver meets you in Arrivals with a name sign and helps with your luggage.', '["Meet & greet in Arrivals", "Flight tracking", "Luggage help", "One price for up to 6 guests"]'::jsonb, '[{"time": "—", "title": "Arrivals meet", "detail": "Driver waits with a name sign."}, {"time": "—", "title": "Transfer", "detail": "Direct to your hotel."}]'::jsonb, '["Private vehicle & driver", "Up to 6 passengers", "Flight tracking"]'::jsonb, '["Gratuities"]'::jsonb, false, true, 90, false, 'Schiphol Airport Private Transfer | Private Tour from Amsterdam', 'Private transfer between Schiphol Airport and your hotel in central Amsterdam. Your driver meets you in Arrivals with a name sign and helps with your lugga', 'schiphol airport private transfer', 'Schiphol Airport Private Transfer — private day tour from Amsterdam');

-- Meeting points for guests who don't want hotel pick-up
-- (check each is a legal place for a car to stop and wait).
INSERT INTO public.meetup_points (name, address, instructions, latitude, longitude, map_url, sort_order, active) VALUES
  ('Amsterdam Centraal (IJ side)', 'De Ruijterkade, 1012 AA Amsterdam', 'At the Kiss & Ride on the IJ side of Centraal Station, behind the station. Your driver messages you on WhatsApp on arrival.', 52.3802, 4.9001, 'https://maps.google.com/?q=Amsterdam+Centraal+Kiss+and+Ride', 1, true),
  ('Rijksmuseum', 'Museumstraat 1, 1071 XX Amsterdam', 'Hobbemastraat side of the Rijksmuseum. Your driver messages you on WhatsApp on arrival.', 52.3600, 4.8852, 'https://maps.google.com/?q=Rijksmuseum+Amsterdam', 2, true),
  ('Passenger Terminal Amsterdam', 'Piet Heinkade 27, 1019 BR Amsterdam', 'Outside the main terminal exit. For cruise passengers.', 52.3770, 4.9100, 'https://maps.google.com/?q=Passenger+Terminal+Amsterdam', 3, true);

INSERT INTO public.tour_meetup_points (tour_id, meetup_point_id, sort_order)
SELECT t.id, m.id, m.sort_order FROM public.tours t CROSS JOIN public.meetup_points m
WHERE t.category_slug <> 'airport';

INSERT INTO public.faqs (question, answer, sort_order, active) VALUES
  ('How does the group price work?', 'Every tour has one price for the whole group, from 1 up to 6 guests. Two people pay the same as six, so the more of you there are, the less it costs each.', 10, true),
  ('What if we are more than 6?', 'Message us. We send a second car or van with its own driver, and both travel together. We quote larger groups separately.', 20, true),
  ('Is hotel pick-up included?', 'Yes. Day tours start and end at your hotel or apartment in central Amsterdam. You can also choose a central meeting point or the cruise terminal.', 30, true),
  ('What kind of car will we travel in?', 'A clean, air-conditioned private car or van, depending on your group size and luggage, driven by your own driver-guide.', 40, true),
  ('How do I book?', 'Book on any tour page and pay a deposit or the full amount online. You get an instant confirmation by email, and your driver''s WhatsApp the day before.', 50, true),
  ('What is your cancellation policy?', 'Free cancellation up to 24 hours before the tour, with a full refund. Cancellations made less than 24 hours before the tour are non-refundable. If you reschedule and later cancel, refund eligibility is calculated from the original booked date and time.', 60, true),
  ('Are entrance tickets included?', 'No. Windmill, museum and Keukenhof tickets are bought separately, usually online with a timed slot. We plan the day around your entry time.', 70, true),
  ('Can we change the plan on the day?', 'Yes. The tour is private, so you can spend longer where you''re enjoying yourselves, skip a stop or add one, as long as the day''s timing allows.', 80, true),
  ('Do you have child seats?', 'Yes, free of charge. Tell us the children''s ages when you book.', 90, true),
  ('Which languages do your drivers speak?', 'All our drivers guide in English, and most also speak Dutch. Ask us about German or Spanish when you book.', 100, true),
  ('Can you pick us up from the cruise terminal?', 'Yes. We meet you outside Passenger Terminal Amsterdam and always bring you back before all-aboard.', 110, true);

INSERT INTO public.custom_tour_components (category, name, description, price_cents, sort_order) VALUES
  ('vehicle', 'Private car or van (1–6 guests)', 'Air-conditioned, with your own driver-guide', 0, 1),
  ('duration', 'Half day (4 hours)', 'Enough for one destination', 22000, 1),
  ('duration', 'Full day (8 hours)', 'Two or three destinations', 40000, 2),
  ('duration', 'Long day (10 hours)', 'For the further places', 50000, 3),
  ('destination', 'Zaanse Schans', 'Windmills, clogs and cheese', 0, 1),
  ('destination', 'Volendam & Marken', 'Fishing villages on the old Zuiderzee', 0, 2),
  ('destination', 'Edam', 'Cheese town and canals', 0, 3),
  ('destination', 'Keukenhof & bulb fields', 'Spring only, mid-March to mid-May', 3000, 4),
  ('destination', 'Delft', 'Canals and Delft Blue', 3000, 5),
  ('destination', 'The Hague & Scheveningen', 'Binnenhof, Mauritshuis and the beach', 3000, 6),
  ('destination', 'Kinderdijk', 'Nineteen UNESCO windmills', 4000, 7),
  ('destination', 'Giethoorn', 'The village without roads', 8000, 8),
  ('destination', 'Amsterdam city highlights', 'Canal ring, Museum Quarter, Amstel', 0, 9),
  ('addon', 'Child seat', 'Free, tell us the ages', 0, 1),
  ('addon', 'Extra hour', 'Add one hour to the day', 5500, 2);

INSERT INTO public.travel_categories (slug, name, description, sort_order) VALUES
  ('plan-your-trip', 'Plan Your Trip', 'Itineraries, timing and practical planning for an Amsterdam visit.', 1),
  ('things-to-do', 'Things to Do', 'Neighbourhood guides, canals and the best of Amsterdam by day and night.', 2),
  ('travelers', 'Travelers', 'Advice for families, couples, seniors, groups and first-time visitors.', 3),
  ('day-trips', 'Day Trips', 'Zaanse Schans, Volendam, Marken, Keukenhof and other trips within reach of Amsterdam.', 4),
  ('transport-practical', 'Transport & Practical', 'Getting around Amsterdam, Schiphol, bikes, trams and accessibility.', 5),
  ('travel-tips', 'Travel Tips', 'Local know-how that makes an Amsterdam trip easier.', 6)
ON CONFLICT (slug) DO UPDATE SET name = excluded.name, description = excluded.description;

INSERT INTO public.destinations (slug, name, heading, intro, body_sections, faqs, related_tour_slugs, published, sort_order) VALUES ('zaanse-schans', 'Zaanse Schans', 'Zaanse Schans Private Tours', 'Working windmills, a clog workshop and wooden Zaan houses twenty-five minutes north of Amsterdam.', '[{"heading": "What to see", "body": "Windmills you can climb, the clog workshop, the cheese farm and the Zaans Museum."}, {"heading": "How long to allow", "body": "Half a day on its own, or a full day with Volendam and Marken."}]'::jsonb, '[]'::jsonb, ARRAY['zaanse-schans-windmills-private','windmills-volendam-marken-day']::text[], true, 1);
INSERT INTO public.destinations (slug, name, heading, intro, body_sections, faqs, related_tour_slugs, published, sort_order) VALUES ('volendam-marken', 'Volendam & Marken', 'Volendam & Marken Private Tours', 'Two old Zuiderzee fishing communities half an hour from Amsterdam: Volendam''s busy harbour and Marken''s quiet green wooden houses.', '[{"heading": "What to see", "body": "Volendam''s harbour front and smoked-fish stalls, the Marken lighthouse and the wooden houses on mounds."}, {"heading": "How long to allow", "body": "A full day together with the Zaanse Schans windmills."}]'::jsonb, '[]'::jsonb, ARRAY['windmills-volendam-marken-day']::text[], true, 2);
INSERT INTO public.destinations (slug, name, heading, intro, body_sections, faqs, related_tour_slugs, published, sort_order) VALUES ('keukenhof', 'Keukenhof', 'Keukenhof Private Tours', 'The world''s best-known spring garden and the striped bulb fields around Lisse, forty minutes south-west of Amsterdam.', '[{"heading": "When to go", "body": "Keukenhof opens from about mid-March to mid-May. Mid to late April is usually the peak for tulips."}, {"heading": "Tickets", "body": "Entry is timed and sold online by Keukenhof; we time your pick-up to your slot."}]'::jsonb, '[]'::jsonb, ARRAY['keukenhof-tulip-fields-private']::text[], true, 3);
INSERT INTO public.destinations (slug, name, heading, intro, body_sections, faqs, related_tour_slugs, published, sort_order) VALUES ('giethoorn', 'Giethoorn', 'Giethoorn Private Day Trips', 'A village with canals instead of streets, thatched farmhouses and wooden footbridges, about 1 hour 45 minutes from Amsterdam.', '[{"heading": "What to see", "body": "The canals by whisper boat or on foot, the old farmhouses and the Weerribben-Wieden national park."}, {"heading": "How long to allow", "body": "A full day, including the drive."}]'::jsonb, '[]'::jsonb, ARRAY['giethoorn-private-day-trip']::text[], true, 4);
INSERT INTO public.business_knowledge (label, category, content, sort_order, active) VALUES
  ('Tour hours', 'hours', 'Tours can start any time between 08:00 and 10:00 for full days, and up to 14:00 for half days, every day.', 10, true),
  ('Pick-up', 'pickup', 'Hotel or apartment pick-up and drop-off in central Amsterdam is included. Guests can also meet at Amsterdam Centraal (IJ side Kiss & Ride), the Rijksmuseum (Hobbemastraat side) or Passenger Terminal Amsterdam.', 20, true),
  ('Pricing', 'pricing', 'Every tour has one price per group, for 1 to 6 guests. Groups of 7 or more need a second vehicle, quoted separately.', 30, true),
  ('Vehicles', 'fleet', 'Air-conditioned private cars for up to 4 guests and vans for 5 to 6 guests, each with its own driver-guide. Child seats are free on request.', 40, true),
  ('Tickets', 'policy', 'Windmill, museum, Keukenhof and boat tickets are never included and are booked by the guest; we plan the day around the entry time.', 50, true),
  ('Car-free streets', 'operations', 'Some streets in Amsterdam''s medieval centre are closed to cars; on the city tour drivers drop guests for short walks there.', 60, true);

-- Message templates seeded by older migrations: swap the city and brand name.
UPDATE public.email_templates SET
  subject = replace(replace(replace(replace(subject, 'Tuk Tuk 24 Lisbon', 'Amsterdam Private Tours'), 'Lisbon', 'Amsterdam'), 'Lisboa', 'Amsterdam'), 'Tuk Tuk 24', 'Amsterdam Private Tours'),
  heading = replace(replace(replace(replace(heading, 'Tuk Tuk 24 Lisbon', 'Amsterdam Private Tours'), 'Lisbon', 'Amsterdam'), 'Lisboa', 'Amsterdam'), 'Tuk Tuk 24', 'Amsterdam Private Tours'),
  intro   = replace(replace(replace(replace(intro, 'Tuk Tuk 24 Lisbon', 'Amsterdam Private Tours'), 'Lisbon', 'Amsterdam'), 'Lisboa', 'Amsterdam'), 'Tuk Tuk 24', 'Amsterdam Private Tours'),
  outro   = replace(replace(replace(replace(outro, 'Tuk Tuk 24 Lisbon', 'Amsterdam Private Tours'), 'Lisbon', 'Amsterdam'), 'Lisboa', 'Amsterdam'), 'Tuk Tuk 24', 'Amsterdam Private Tours'),
  cta_url = replace(cta_url, 'tuktuk24lisbon.com', 'your-domain.com');
UPDATE public.guest_message_templates SET
  body = replace(replace(replace(replace(replace(replace(body, 'Tuk Tuk 24 Lisbon', 'Amsterdam Private Tours'), 'Lisbon traffic', 'Amsterdam traffic'), 'Lisboa', 'Amesterdão'), 'Lisbon', 'Amsterdam'), 'Tuk Tuk 24', 'Amsterdam Private Tours'), 'tuk-tuk', 'car');

COMMIT;
