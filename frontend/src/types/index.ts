export type UserRole = 'super_admin' | 'coordinator' | 'supplier' | 'driver';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export type EmergencyCategory =
  | 'Flood'
  | 'Cyclone'
  | 'Earthquake'
  | 'Landslide'
  | 'Wildfire'
  | 'Heavy Rainfall'
  | 'Infrastructure Failure'
  | 'Supply Chain Disruption';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type EmergencyStatus =
  | 'REPORTED'
  | 'ANALYZING'
  | 'PLAN_PROPOSED'
  | 'APPROVED'
  | 'DISPATCHED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export interface ResourceRequirement {
  itemType: string;
  unit: string;
  requiredQty: number;
  allocatedQty: number;
  fulfilledQty: number;
}

export interface Emergency {
  _id: string;
  incidentCode: string;
  title: string;
  category: EmergencyCategory;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    state: string;
  };
  affectedPopulation: number;
  severity: SeverityLevel;
  priorityScore: number;
  status: EmergencyStatus;
  requiredResources: ResourceRequirement[];
  reportedAt: string;
  aiConfidence?: number;
  aiSummary?: string;
}

export type ReliefOrderStatus =
  | 'AI_PROPOSED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SUPPLIER_ACCEPTED'
  | 'READY_FOR_PICKUP'
  | 'DRIVER_ASSIGNED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED';

export interface ReliefOrderItem {
  itemType: string;
  unit: string;
  quantity: number;
  fulfilledQty: number;
}

export interface ReliefOrder {
  _id: string;
  orderCode: string;
  emergencyId: string | Emergency;
  supplierId: string | { _id: string; name: string; location: { lat: number; lng: number; city: string } };
  warehouseId?: string;
  driverId?: string | { _id: string; name: string; phone?: string };
  vehicleId?: string | { _id: string; registrationNumber: string; type: string; capacityKg: number };
  items: ReliefOrderItem[];
  status: ReliefOrderStatus;
  totalWeightKg: number;
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  aiConfidence?: number;
  aiRationale?: string;
  approvalNote?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}
