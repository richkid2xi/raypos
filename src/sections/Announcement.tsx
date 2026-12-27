import { ArrowRight } from 'lucide-react'

import { announcement } from '../content'
import { Link } from '../lib/router'

export function Announcement() {
  return (
    <div className="bg-bar">
      <Link
        href={announcement.href}
        className="group mx-auto flex min-h-11 sm:min-h-12 max-w-[1920px] items-center justify-center gap-2 px-5 py-2.5 text-center text-[14px] text-ink-2 hover:text-ink sm:px-6 sm:text-[15px] lg:px-[clamp(28px,3.2vw,60px)]"
      >
        {announcement.label}
        <ArrowRight className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  )
}
