-- 0015: switch the foundation off.
-- Visitors (and signed-in callers) can no longer submit applications or attach
-- documents, even by calling the database directly. Existing applications,
-- documents and their policies are kept, so members can still read them.
-- To switch it back on, re-run the grant statements at the end of 0012 and set
-- FOUNDATION_ENABLED to true in src/lib/foundation.ts.

revoke execute on function public.submit_application(jsonb) from anon, authenticated;
revoke execute on function public.application_upload_slots(uuid, text) from anon, authenticated;
revoke execute on function
  public.add_application_document(uuid, text, text, text, text, int, int, int, int, text)
  from anon, authenticated;
