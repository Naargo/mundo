// Finer Portuguese: branding and copy for the kit app. See kit/src/course.ts.
import type { CourseConfig } from "@kit/course";

// The Portuguese flag, simplified: the armillary sphere and the shield sit
// on the line between green and red.
function Flag({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" fill="#DA291C" />
      <rect width="26" height="64" fill="#046A38" />
      <g fill="none" stroke="#FFE000" strokeWidth="2.2">
        <circle cx="26" cy="32" r="13" />
        <ellipse cx="26" cy="32" rx="13" ry="4.5" />
        <ellipse cx="26" cy="32" rx="13" ry="4.5" transform="rotate(-35 26 32)" />
      </g>
      <path d="M19 24h14v9a7 7 0 0 1-14 0z" fill="#DA291C" stroke="#FFFFFF" strokeWidth="1" />
      <path d="M22 27h8v6a4 4 0 0 1-8 0z" fill="#FFFFFF" />
      <g fill="#003399">
        <circle cx="26" cy="29.5" r="1.3" />
        <circle cx="23.6" cy="32" r="1.3" />
        <circle cx="26" cy="32" r="1.3" />
        <circle cx="28.4" cy="32" r="1.3" />
        <circle cx="26" cy="34.5" r="1.3" />
      </g>
    </svg>
  );
}

export const course: CourseConfig = {
  appName: "Finer Portuguese",
  storageKey: "bora",
  // 2: clips gained a leading pause (TTS_LEADING_SILENCE_MS).
  audioCacheVersion: "2",
  Logo: Flag,
  tagline: "Learn European Portuguese by thinking, not memorizing",
  loginIntro: (
    <>
      A beginner's course in European Portuguese, the Portuguese of Portugal, in the spirit of
      the <em>Language Transfer</em> thinking method. You build sentences instead of memorizing
      them, and you hear every one.
    </>
  ),
  loginPoints: [
    "Short lessons that build real sentences from the first day",
    "Hear it, type it: train your ear for the vowels people in Portugal swallow",
    "Tap any phrase to hear it said",
    "Your progress syncs across devices",
  ],
  methodNotes: (
    <>
      <p>
        Language Transfer teaches by audio. This app adapts the approach to{" "}
        <strong>reading and writing</strong>: you read the teacher's explanations as notes, and
        you type your answers instead of saying them. Every Portuguese phrase has audio (tap the speaker).
      </p>
      <p>
        Portuguese is written more clearly than it's spoken. Once you know the rules you can say
        almost any word you read, but you often can't write a word you hear. So some exercises
        play a phrase and ask you to type it. That's the hard direction, and it's the one you
        need when a neighbour talks to you.
      </p>
      <p>
        Everything here is the Portuguese of Portugal: <strong>tu</strong> with friends,{" "}
        <strong>estou a falar</strong>, <strong>autocarro</strong>, <strong>pequeno-almoço</strong>.
        If you've heard Brazilian Portuguese, expect it to sound different.
      </p>
      <h3>How words sound</h3>
      <p>
        We don't spell out pronunciations. Tap a green word in a note to hear it, and the note
        tells you what to listen for. The voice is European Portuguese.
      </p>
    </>
  ),
  phrases: { correct: "Certo!", bravo: "Muito bem!", courseEnd: "Parabéns!" },
  levels: [
    // Spread over the whole course: about 780 XP in module 1, 1,130 in
    // module 2, and roughly 9,000 for all eight modules. Student comes
    // during module 1, Neighbour at the end of module 2, Sage near the end.
    { title: "Novato", titleEn: "Newcomer", floor: 0 },
    { title: "Aluno", titleEn: "Student", floor: 500 },
    { title: "Vizinho", titleEn: "Neighbour", floor: 1900 },
    { title: "Amigo", titleEn: "Friend", floor: 3500 },
    { title: "Conversador", titleEn: "Talker", floor: 5500 },
    { title: "Sábio", titleEn: "Sage", floor: 8000 },
  ],
  // First lesson of module 2, where real sentences start: early enough that
  // losing this browser's progress would sting.
  signinNudgeLesson: "m2l1",
};
