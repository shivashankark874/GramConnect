import { Complaint } from '../types/gramconnect';

/**
 * Extracts normalized Area / Locality and Cross / Street values from a complaint.
 * Preserves full backward compatibility with existing legacy records that only stored
 * `location` and/or `ward` without modifying or deleting those records.
 */
export function getComplaintArea(complaint: Pick<Complaint, 'areaName' | 'ward' | 'location'>): string {
  const area = complaint.areaName?.trim();
  if (area) return area;
  const legacyWard = complaint.ward?.trim();
  if (legacyWard) return legacyWard;
  return complaint.location?.trim() || 'Not specified';
}

export function getComplaintCross(
  complaint: Pick<Complaint, 'crossName' | 'areaName' | 'location'>,
): string {
  const cross = complaint.crossName?.trim();
  if (cross) return cross;
  // For legacy records without an explicit crossName, display the original location string
  const legacyLocation = complaint.location?.trim();
  const area = complaint.areaName?.trim();
  if (legacyLocation && legacyLocation !== area) {
    return legacyLocation;
  }
  return 'Not specified';
}

export function formatComplaintLocation(
  complaint: Pick<Complaint, 'areaName' | 'crossName' | 'location' | 'ward'>,
): string {
  const area = complaint.areaName?.trim();
  const cross = complaint.crossName?.trim();
  if (area && cross) {
    return `${area}, ${cross}`;
  }
  if (area) return area;
  if (cross) return cross;
  if (complaint.location?.trim()) return complaint.location.trim();
  return complaint.ward?.trim() || '';
}

export function composeComplaintLocation(areaName: string, crossName: string): string {
  return [areaName.trim(), crossName.trim()].filter(Boolean).join(', ');
}
