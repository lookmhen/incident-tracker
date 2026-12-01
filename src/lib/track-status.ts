export interface PublicTrackedIncident {
  ticketNo: string;
  title: string;
  description: string;
  category: string;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH';
  status: string;
  createdAt: string;
  closedAt: string | null;
  resolution: string | null;
  resolutionType: string | null;
  workaroundNote: string | null;
}

/**
 * Strictly sanitizes an incident record for public /track endpoints.
 * Excludes reporterName, contactInfo, department, assignedTo, managerComment, and internal notes.
 */
export function toPublicTrackedIncident(inc: {
  ticketNo: string;
  title: string;
  description: string;
  category?: string | null;
  categoryRel?: { name?: string | null } | null;
  urgency: string;
  status: string;
  createdAt: Date | string;
  closedAt?: Date | string | null;
  resolution?: string | null;
  resolutionType?: string | null;
  workaroundNote?: string | null;
}): PublicTrackedIncident {
  const urgency = (inc.urgency === 'HIGH' || inc.urgency === 'MEDIUM' ? inc.urgency : 'LOW') as
    | 'LOW'
    | 'MEDIUM'
    | 'HIGH';
  return {
    ticketNo: inc.ticketNo,
    title: inc.title,
    description: inc.description,
    category: inc.categoryRel?.name || inc.category || 'Uncategorized',
    urgency,
    status: inc.status,
    createdAt: inc.createdAt instanceof Date ? inc.createdAt.toISOString() : String(inc.createdAt),
    closedAt: inc.closedAt
      ? inc.closedAt instanceof Date
        ? inc.closedAt.toISOString()
        : String(inc.closedAt)
      : null,
    resolution: inc.resolution ?? null,
    resolutionType: inc.resolutionType ?? null,
    workaroundNote: inc.workaroundNote ?? null,
  };
}

export interface PublicTrackStage {
  isCompletedForUser: boolean;
  isInProgress: boolean;
  progressWidth: '0%' | '50%' | '100%';
  step2Note: string;
}

/**
 * Maps internal incident workflow status to user-facing /track stepper stages.
 * PENDING_CONFIRM displays as completed so end users can resume work without waiting on Manager sign-off.
 */
export function getPublicTrackStage(status?: string | null): PublicTrackStage {
  const norm = (status || '').trim().toUpperCase();
  const isCompletedForUser = norm === 'PENDING_CONFIRM' || norm === 'RESOLVED' || norm === 'CLOSED';
  const isInProgress = !isCompletedForUser && (norm === 'IN_PROGRESS' || norm === 'ON_HOLD');

  return {
    isCompletedForUser,
    isInProgress,
    progressWidth: isCompletedForUser ? '100%' : isInProgress ? '50%' : '0%',
    step2Note: norm === 'ON_HOLD' ? 'รอข้อมูลเพิ่มเติม' : '',
  };
}
