-- Remove the insecure UPDATE policy for seats
DROP POLICY IF EXISTS "Authenticated users can update seats when booking" ON public.seats;

-- Create a secure function to handle seat booking
CREATE OR REPLACE FUNCTION public.book_seats(
  p_user_id UUID,
  p_showtime_id UUID,
  p_seat_ids UUID[],
  p_total_amount NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking_id UUID;
  v_seat_id UUID;
  v_is_booked BOOLEAN;
  v_showtime_ended BOOLEAN;
  v_end_time TIMESTAMPTZ;
BEGIN
  -- Check if user is authenticated
  IF p_user_id IS NULL OR p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Check if showtime has ended
  SELECT end_time INTO v_end_time
  FROM public.showtimes
  WHERE id = p_showtime_id;

  IF v_end_time < NOW() THEN
    RAISE EXCEPTION 'Cannot book seats for a showtime that has ended';
  END IF;

  -- Check if any of the seats are already booked
  FOREACH v_seat_id IN ARRAY p_seat_ids
  LOOP
    SELECT is_booked INTO v_is_booked
    FROM public.seats
    WHERE id = v_seat_id AND showtime_id = p_showtime_id
    FOR UPDATE; -- Lock the row to prevent race conditions

    IF v_is_booked THEN
      RAISE EXCEPTION 'One or more seats are already booked';
    END IF;
  END LOOP;

  -- Create the booking
  INSERT INTO public.bookings (user_id, showtime_id, seat_ids, total_amount)
  VALUES (p_user_id, p_showtime_id, p_seat_ids, p_total_amount)
  RETURNING id INTO v_booking_id;

  -- Create booked_seats entries
  FOREACH v_seat_id IN ARRAY p_seat_ids
  LOOP
    INSERT INTO public.booked_seats (booking_id, seat_id)
    VALUES (v_booking_id, v_seat_id);
  END LOOP;

  -- Update seats to mark them as booked
  UPDATE public.seats
  SET is_booked = TRUE
  WHERE id = ANY(p_seat_ids) AND showtime_id = p_showtime_id;

  -- Update showtime available seats count
  UPDATE public.showtimes
  SET available_seats = available_seats - array_length(p_seat_ids, 1)
  WHERE id = p_showtime_id;

  RETURN v_booking_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.book_seats TO authenticated;