-- Booking references use the QUE Holland prefix (QH-YYYY-0001).
CREATE OR REPLACE FUNCTION public.bookings_set_reference()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE yr text; n integer;
BEGIN
  IF NEW.booking_reference IS NULL THEN
    yr := to_char(coalesce(NEW.created_at, now()), 'YYYY');
    SELECT coalesce(max(substring(booking_reference from 9)::int), 0) + 1 INTO n
      FROM public.bookings WHERE booking_reference LIKE 'QH-' || yr || '-%';
    NEW.booking_reference := 'QH-' || yr || '-' || lpad(n::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$function$;
update public.bookings set booking_reference = 'QH-' || substring(booking_reference from 4) where booking_reference like 'TT-%';
