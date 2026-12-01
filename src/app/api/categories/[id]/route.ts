import { NextRequest, NextResponse } from 'next/server';
import { CategoryService } from '@/lib/services/category.service';
import { IncidentServiceError } from '@/lib/services/incident-errors';
import { checkApiAccess } from '@/lib/api-guard';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await checkApiAccess(req, { requireAuth: true });
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await req.json();

    const updated = await CategoryService.updateCategory(id, {
      name: body.name,
      description: body.description,
      color: body.color,
      icon: body.icon,
      isActive: body.isActive,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error instanceof IncidentServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message || 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await checkApiAccess(req, { requireAuth: true });
  if (denied) return denied;

  try {
    const { id } = await params;
    await CategoryService.deleteCategory(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete category' }, { status: 500 });
  }
}
