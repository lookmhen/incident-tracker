import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import prisma from '../src/lib/prisma';
import { IncidentService } from '../src/lib/services/incident.service';
import { GET as trackBatchHandler } from '../src/app/api/track/route';
import { GET as trackGetHandler } from '../src/app/api/track/[id]/route';
import { getPublicTrackStage } from '../src/lib/track-status';

describe('15. Public Tracking Portal Status & Sanitization', () => {
  const createdIds: string[] = [];

  after(async () => {
    if (createdIds.length > 0) {
      await prisma.incident.deleteMany({ where: { id: { in: createdIds } } });
    }
  });

  it('maps PENDING_CONFIRM, RESOLVED, CLOSED to completed Step 3 and keeps ON_HOLD/IN_PROGRESS at Step 2', () => {
    assert.deepEqual(getPublicTrackStage('OPEN'), {
      isCompletedForUser: false,
      isInProgress: false,
      progressWidth: '0%',
      step2Note: '',
    });

    assert.deepEqual(getPublicTrackStage('IN_PROGRESS'), {
      isCompletedForUser: false,
      isInProgress: true,
      progressWidth: '50%',
      step2Note: '',
    });

    assert.deepEqual(getPublicTrackStage('ON_HOLD'), {
      isCompletedForUser: false,
      isInProgress: true,
      progressWidth: '50%',
      step2Note: 'รอข้อมูลเพิ่มเติม',
    });

    for (const status of ['PENDING_CONFIRM', ' pending_confirm ', 'RESOLVED', 'CLOSED']) {
      assert.deepEqual(getPublicTrackStage(status), {
        isCompletedForUser: true,
        isInProgress: false,
        progressWidth: '100%',
        step2Note: '',
      });
    }
  });

  it('returns no-store headers, Uncategorized fallback, resolution notes for PENDING_CONFIRM, and omits internal fields', async () => {
    const inc = await IncidentService.createIncident({
      reporterName: 'Track Portal User',
      department: 'Finance',
      contactInfo: 'ext-1234',
      title: 'SAP Login Issue',
      description: 'Cannot access SAP GUI',
      urgency: 'MEDIUM',
    });
    createdIds.push(inc.id);

    await prisma.incident.update({
      where: { id: inc.id },
      data: {
        status: 'PENDING_CONFIRM',
        assignedTo: 'IT Staff A',
        resolution: 'Reset user lock in SU01',
        resolutionType: 'WORKAROUND',
        workaroundNote: 'Change password on first login',
        managerComment: 'Internal manager note',
      },
    });

    const req = new NextRequest(`http://localhost:3000/api/track/${inc.ticketNo}`);
    const res = await trackGetHandler(req, { params: Promise.resolve({ id: inc.ticketNo }) });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') || '', /no-store/);

    const body = await res.json();
    assert.equal(body.status, 'PENDING_CONFIRM');
    assert.equal(body.category, 'Uncategorized');
    assert.equal(body.resolution, 'Reset user lock in SU01');
    assert.equal(body.resolutionType, 'WORKAROUND');
    assert.equal(body.workaroundNote, 'Change password on first login');
    assert.equal('managerComment' in body, false);
    assert.equal('contactInfo' in body, false);
    assert.equal('assignedTo' in body, false);
  });

  it('batch GET /api/track?tickets=... returns sanitized tickets with active-first ordering and no PII', async () => {
    const resolvedInc = await prisma.incident.create({
      data: {
        ticketNo: 'INC-202611-9811',
        reporterName: 'Private User A',
        department: 'HR',
        contactInfo: '081-111-1111',
        title: 'Resolved Laptop Issue',
        description: 'Battery drained quickly',
        urgency: 'LOW',
        status: 'RESOLVED',
        resolution: 'Replaced battery',
        createdAt: new Date('2026-11-20T10:00:00.000Z'),
        closedAt: new Date('2026-11-20T12:00:00.000Z'),
      },
    });
    createdIds.push(resolvedInc.id);

    const openInc = await prisma.incident.create({
      data: {
        ticketNo: 'INC-202611-9812',
        reporterName: 'Private User B',
        department: 'IT',
        contactInfo: '082-222-2222',
        title: 'Active Printer Issue',
        description: 'Paper jam on floor 2',
        urgency: 'MEDIUM',
        status: 'OPEN',
        createdAt: new Date('2026-11-19T08:00:00.000Z'),
      },
    });
    createdIds.push(openInc.id);

    const req = new NextRequest(
      `http://localhost:3000/api/track?tickets=${resolvedInc.ticketNo},${openInc.ticketNo}`
    );
    const res = await trackBatchHandler(req);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') || '', /no-store/);

    const body = await res.json();
    assert.equal(body.tickets.length, 2);
    // Active OPEN ticket comes before RESOLVED even if created earlier
    assert.equal(body.tickets[0].ticketNo, openInc.ticketNo);
    assert.equal(body.tickets[1].ticketNo, resolvedInc.ticketNo);
    assert.equal(body.tickets[1].resolution, 'Replaced battery');
    for (const item of body.tickets) {
      assert.equal('reporterName' in item, false);
      assert.equal('contactInfo' in item, false);
      assert.equal('department' in item, false);
      assert.equal('managerComment' in item, false);
    }
  });

  it('returns newest-first disambiguation list when short suffix matches multiple tickets', async () => {
    const older = await prisma.incident.create({
      data: {
        ticketNo: 'INC-202610-9876',
        reporterName: 'User Old',
        department: 'Sales',
        contactInfo: 'ext-100',
        title: 'October Duplicate Suffix',
        description: 'Older incident',
        urgency: 'LOW',
        status: 'RESOLVED',
        resolution: 'Done in Oct',
        createdAt: new Date('2026-10-05T09:00:00.000Z'),
      },
    });
    createdIds.push(older.id);

    const newer = await prisma.incident.create({
      data: {
        ticketNo: 'INC-202611-9876',
        reporterName: 'User New',
        department: 'Ops',
        contactInfo: 'ext-200',
        title: 'November Duplicate Suffix',
        description: 'Newer incident',
        urgency: 'HIGH',
        status: 'OPEN',
        createdAt: new Date('2026-11-05T09:00:00.000Z'),
      },
    });
    createdIds.push(newer.id);

    // Searching short suffix '9876' -> returns multiple sorted newest-first without PII
    const suffixRes = await trackGetHandler(
      new NextRequest('http://localhost:3000/api/track/9876'),
      { params: Promise.resolve({ id: '9876' }) }
    );
    assert.equal(suffixRes.status, 200);
    const suffixBody = await suffixRes.json();
    assert.equal(suffixBody.multiple, true);
    assert.equal(suffixBody.matches.length, 2);
    assert.equal(suffixBody.matches[0].ticketNo, 'INC-202611-9876');
    assert.equal(suffixBody.matches[1].ticketNo, 'INC-202610-9876');
    assert.equal('reporterName' in suffixBody.matches[0], false);
    assert.equal('contactInfo' in suffixBody.matches[0], false);

    // Exact ticketNo still returns the single object directly
    const exactRes = await trackGetHandler(
      new NextRequest(`http://localhost:3000/api/track/${older.ticketNo}`),
      { params: Promise.resolve({ id: older.ticketNo }) }
    );
    assert.equal(exactRes.status, 200);
    const exactBody = await exactRes.json();
    assert.equal(exactBody.multiple, undefined);
    assert.equal(exactBody.ticketNo, older.ticketNo);
  });
});
