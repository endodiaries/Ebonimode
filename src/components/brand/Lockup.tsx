/**
 * The signature lockup: one calligraphy word (Pinyon Script, in emerald) floating just above
 * the spaced Marcellus capitals. Screen readers hear it as one phrase. Use sparingly: one per
 * section, and only on headings and sign-offs.
 */
export function Lockup({ script, caps }: { script: string; caps: string }) {
  return (
    <span className="lockup">
      <span className="lockup-script font-script" aria-hidden="true">
        {script}
      </span>
      <span className="lockup-caps">
        <span className="sr-only">{script} </span>
        {caps}
      </span>
    </span>
  );
}
