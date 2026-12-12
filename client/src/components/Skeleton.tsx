import type { ReactNode } from 'react'

type SkeletonProps = { label: string; className?: string; children: ReactNode }

function Skeleton({ label, className, children }: SkeletonProps) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

type BlockProps = { className: string }

function Block({ className }: BlockProps) {
  return <div className={'rounded-lg bg-muted/25 motion-safe:animate-pulse ' + className} />
}

function TitleAndDetails() {
  return (
    <div className="space-y-3">
      <Block className="h-5 w-5/6" />
      <Block className="h-4 w-2/3" />
    </div>
  )
}

type ReportsSkeletonProps = { label: string; home?: boolean }

export function ReportsSkeleton({ label, home = false }: ReportsSkeletonProps) {
  return (
    <Skeleton label={label} className={home ? 'report-list' : ''}>
      <div className="space-y-3">
        {[1, 2, 3].map((id) => (
          <div key={id} className="report-card">
            <Block className="h-10 w-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-3">
              <TitleAndDetails />
              <div className="flex justify-between">
                <Block className="h-7 w-1/4" />
                <Block className="h-7 w-1/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

export function ImpactSkeleton() {
  return (
    <div aria-hidden="true" className="glass space-y-4 p-5">
      <Block className="h-7 w-1/3" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((id) => <Block key={id} className="h-16" />)}
      </div>
      <Block className="h-8 w-5/6" />
    </div>
  )
}

type RowsProps = { count: number }

function Rows({ count }: RowsProps) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="flex justify-between py-2.5">
      <Block className="h-5 w-1/2" />
      <Block className="h-5 w-1/5" />
    </div>
  ))
}

type LoadingProps = { label: string }

export function CityStatusSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
        {[1, 2, 3, 4].map((id) => (
          <div key={id} className="glass space-y-1 p-4 sm:p-5">
            <Block className="h-5 w-3/4" />
            <Block className="h-8 w-1/3" />
          </div>
        ))}
      </div>
      <Block className="mt-4 h-6 w-1/2" />
      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_3fr]">
        <div className="glass space-y-6 p-5">
          <Block className="h-7 w-2/3" />
          {[1, 2, 3, 4].map((id) => <Block key={id} className="h-16" />)}
        </div>
        <div className="glass p-5">
          <Block className="mb-4 h-7 w-2/3" />
          <Rows count={11} />
        </div>
      </div>
    </Skeleton>
  )
}

export function SummarySkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      <div className="grid gap-5 md:grid-cols-3">
        {[3, 4, 2].map((count) => (
          <div key={count} className="glass p-5">
            <Block className="mb-2 h-6 w-2/3" />
            <Rows count={count} />
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

export function QueueSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      <div className="space-y-3 lg:glass lg:space-y-0 lg:divide-y lg:divide-edge">
        {[1, 2, 3].map((id) => (
          <div key={id} className="grid items-center gap-3 p-4 max-lg:glass sm:p-5 lg:grid-cols-[minmax(0,1fr)_10rem_7rem_14rem]">
            <div className="space-y-2">
              <Block className="h-4 w-24" />
              <TitleAndDetails />
            </div>
            <Block className="h-8 w-32" />
            <Block className="h-5 w-24" />
            <Block className="h-10" />
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

type PhotoSkeletonProps = { label: string; count: number }

export function PhotoSkeleton({ label, count }: PhotoSkeletonProps) {
  return (
    <Skeleton label={label}>
      <div className="space-y-3">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="glass grid items-center gap-4 p-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:p-5">
            <Block className="h-44" />
            <div className="space-y-3">
              <Block className="h-4 w-24" />
              <TitleAndDetails />
              <Block className="h-10 w-48 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

export function TrackingSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label} className="mx-auto my-8 w-[92%] max-w-5xl">
      <div className="grid items-start gap-5 md:grid-cols-[3fr_2fr]">
        <div className="glass space-y-4 p-5">
          <Block className="h-7 w-1/3" />
          <Block className="h-9 w-5/6" />
          <Block className="h-5 w-1/2" />
          <Block className="h-14" />
          <Block className="h-8 w-28" />
          <Block className="h-64" />
        </div>
        <div className="glass space-y-5 p-5">
          <Block className="h-7 w-1/2" />
          <Block className="h-24" />
          <TitleAndDetails />
          <TitleAndDetails />
        </div>
      </div>
    </Skeleton>
  )
}

export function NotificationsSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      {[1, 2].map((id) => (
        <div key={id} className="space-y-2 px-2 py-3">
          <Block className="h-6 w-5/6" />
          <Block className="h-7 w-1/3" />
          <Block className="h-5 w-2/3" />
        </div>
      ))}
    </Skeleton>
  )
}
