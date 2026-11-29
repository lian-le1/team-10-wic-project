-- Everyone signs in before calling these, so signed-out callers lose access.
-- authenticated keeps the EXECUTE granted in the first migration.
revoke execute on function public.create_family(text, text) from public, anon;
revoke execute on function public.request_to_join(text, text) from public, anon;
revoke execute on function public.find_family_by_code(text) from public, anon;
