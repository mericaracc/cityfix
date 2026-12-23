import type { ReactNode } from 'react'
import styles from './Skeleton.module.css'
import reportStyles from './ReportCard.module.css'

type SkeletonProps = { label: string; className?: string; children: ReactNode }

function Skeleton({ label, className, children }: SkeletonProps) {
  return (
    <div role="status" className={className}>
      <span className="visually-hidden">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

type BlockProps = { className: string }

function Block({ className }: BlockProps) {
  return <div className={`${styles.block} ${className}`} />
}

function TitleAndDetails() {
  return (
    <div className={styles.details}>
      <Block className={styles.title} />
      <Block className={styles.meta} />
    </div>
  )
}

type ReportsSkeletonProps = { label: string; className?: string }

export function ReportsSkeleton({ label, className }: ReportsSkeletonProps) {
  return (
    <Skeleton label={label} className={className}>
      <div className={styles.reports}>
        {[1, 2, 3].map((id) => (
          <div key={id} className={reportStyles.card}>
            <Block className={styles.badge} />
            <div className={styles.content}>
              <TitleAndDetails />
              <div className={styles.actions}>
                <Block className={styles.status} />
                <Block className={styles.support} />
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
    <div aria-hidden="true" className={`glass ${styles.impact}`}>
      <Block className={styles.sectionName} />
      <div className={styles.stats}>
        {[1, 2, 3, 4].map((id) => <Block key={id} className={styles.stat} />)}
      </div>
      <Block className={styles.thanks} />
    </div>
  )
}

type RowsProps = { count: number }

function Rows({ count }: RowsProps) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className={styles.row}>
      <Block className={styles.rowLabel} />
      <Block className={styles.count} />
    </div>
  ))
}

type LoadingProps = { label: string }

export function CityStatusSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      <div className={styles.tiles}>
        {[1, 2, 3, 4].map((id) => (
          <div key={id} className={`glass ${styles.tile}`}>
            <Block className={styles.tileLabel} />
            <Block className={styles.total} />
          </div>
        ))}
      </div>
      <Block className={styles.overview} />
      <div className={styles.charts}>
        <div className={`glass ${styles.chart}`}>
          <Block className={styles.chartName} />
          {[1, 2, 3, 4].map((id) => <Block key={id} className={styles.stat} />)}
        </div>
        <div className={`glass ${styles.table}`}>
          <Block className={styles.tableName} />
          <Rows count={11} />
        </div>
      </div>
    </Skeleton>
  )
}

export function SummarySkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label}>
      <div className={styles.summary}>
        {[3, 4, 2].map((count) => (
          <div key={count} className={`glass ${styles.summaryCard}`}>
            <Block className={styles.summaryName} />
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
      <div className={styles.queue}>
        {[1, 2, 3].map((id) => (
          <div key={id} className={`glass ${styles.queueRow}`}>
            <div className={styles.description}>
              <Block className={styles.code} />
              <TitleAndDetails />
            </div>
            <Block className={styles.category} />
            <Block className={styles.votes} />
            <Block className={styles.update} />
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
      <div className={styles.photos}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className={`glass ${styles.review}`}>
            <Block className={styles.photo} />
            <div className={styles.details}>
              <Block className={styles.code} />
              <TitleAndDetails />
              <Block className={styles.reviewActions} />
            </div>
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

export function TrackingSkeleton({ label }: LoadingProps) {
  return (
    <Skeleton label={label} className={styles.tracking}>
      <div className={styles.columns}>
        <div className={`glass ${styles.report}`}>
          <Block className={styles.sectionName} />
          <Block className={styles.reportTitle} />
          <Block className={styles.location} />
          <Block className={styles.body} />
          <Block className={styles.button} />
          <Block className={styles.map} />
        </div>
        <div className={`glass ${styles.history}`}>
          <Block className={styles.historyTitle} />
          <Block className={styles.progress} />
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
        <div key={id} className={styles.notification}>
          <Block className={styles.notificationTitle} />
          <Block className={styles.sectionName} />
          <Block className={styles.note} />
        </div>
      ))}
    </Skeleton>
  )
}
