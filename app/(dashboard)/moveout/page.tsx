'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {Input} from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Home, CheckCircle, XCircle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { listMoveOuts, updateMoveOut } from '@/redux/actions/domain/moveOut';
import { AppDispatch, RootState } from '@/redux/store';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { format } from 'date-fns';

const ITEMS_PER_PAGE = 10;

export default function MoveOutsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { moveOuts, count, loading, updating, error, updateError } = useSelector(
    (state: RootState) => state.moveOut || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page,setPage] = useState(1);
  const [selectedMoveOut, setSelectedMoveOut] = useState<any>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  // Override for INVENTORY.MOVE_OUT_CHECKLIST_PENDING (domain requires a signed move-out checklist)
  const [force, setForce] = useState(false);
  const [checklistBlocked, setChecklistBlocked] = useState(false);

  const pendingCount = moveOuts.filter(m => m.moveOutStatus === 'PENDING').length;
  const processedCount = moveOuts.filter(m => m.moveOutStatus === 'APPROVED' || m.moveOutStatus === 'REJECTED').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(()=>{
    dispatch(listDomainBuildings({limit:20,offset:0}))
  },[dispatch])

  useEffect(() => {
    if (buildings.length > 0 && !filterBuildingId) {
      setFilterBuildingId(buildings[0].id);
    }
  }, [buildings]);

  const fetchMoveOuts = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listMoveOuts({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        })
      );
    },
    [dispatch,filterBuildingId]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchMoveOuts(1, term);
    }, 500),
    [fetchMoveOuts]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchMoveOuts(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchMoveOuts]);

  useEffect(() => {
    if (error) toast.error(error);
    if (updateError) toast.error(updateError);
  }, [error, updateError]);

  const handleStatusChange = async () => {
    if (!selectedMoveOut) return;

    const result = await dispatch(
      updateMoveOut({
        moveOutId: selectedMoveOut.id,
        moveOutStatus: newStatus,
        force: newStatus === 'APPROVED' && force,
      })
    );

    if (updateMoveOut.rejected.match(result)) {
      const msg = String(result.payload || '');
      if (/MOVE_OUT_CHECKLIST_PENDING|checklist/i.test(msg)) setChecklistBlocked(true);
      return;
    }

    if (updateMoveOut.fulfilled.match(result)) {
      toast.success(`Move-out request ${newStatus.toLowerCase()} successfully!`);
      setStatusDialogOpen(false);
      setSelectedMoveOut(null);
    }
  };
  useEffect(() => {
    if (buildings.length > 0 && !filterBuildingId) {
      setFilterBuildingId(buildings[0].id);
    }
  }, [buildings]);

  const openStatusDialog = (moveOut: any, status: 'APPROVED' | 'REJECTED') => {
    setSelectedMoveOut(moveOut);
    setNewStatus(status);
    setForce(false);
    setChecklistBlocked(false);
    setStatusDialogOpen(true);
  };

  const getTenantName = (moveOut: any): string => {
    const first = currentLang === 'ar' && moveOut?.user?.firstName?.ar
      ? moveOut.user.firstName.ar
      : moveOut?.user?.firstName?.en || '';
    const last = currentLang === 'ar' && moveOut?.user?.lastName?.ar
      ? moveOut.user.lastName.ar
      : moveOut?.user?.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Requests</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Home className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : pendingCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-100">
              <Home className="h-6 w-6 text-orange-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Processed</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : processedCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <CheckCircle className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Move-Out Requests</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tenants..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={filterBuildingId} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="All Buildings" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Buildings</SelectItem>
                  {buildings.map((building: any) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Move-Out Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : moveOuts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No move-out requests found
                    </TableCell>
                  </TableRow>
                ) : (
                  moveOuts.map((moveOut: any) => (
                    <TableRow key={moveOut.id}>
                      <TableCell className="font-medium">{getTenantName(moveOut)}</TableCell>
                      <TableCell>{moveOut.user?.email || '—'}</TableCell>
                      <TableCell>{moveOut.user?.phoneNumber || '—'}</TableCell>
                      <TableCell>
                        {moveOut.moveOutDate ? format(new Date(moveOut.moveOutDate), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            moveOut.moveOutStatus === 'APPROVED' ? 'default' :
                            moveOut.moveOutStatus === 'REJECTED' ? 'destructive' :
                            moveOut.moveOutStatus === 'PENDING' ? 'secondary' : 'outline'
                          }
                        >
                          {moveOut.moveOutStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        {moveOut.moveOutStatus === 'PENDING' ? (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                              onClick={() => openStatusDialog(moveOut, 'APPROVED')}
                              disabled={updating} aria-label="Approve" title="Approve">
                              <CheckCircle className="h-4 w-4 text-white" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                              onClick={() => openStatusDialog(moveOut, 'REJECTED')}
                              disabled={updating} aria-label="Remove" title="Remove">
                              <XCircle className="h-4 w-4 text-white" />
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline">Processed</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        {/* Pagination */}
        <div className="px-4 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
                  className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink
                    href="#"
                    isActive={p === page}
                    onClick={(e) => { e.preventDefault(); setPage(p); }}
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => { e.preventDefault(); if (page < totalPages) setPage(page + 1); }}
                  className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      {/* Status Update Confirmation */}
      <AlertDialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {newStatus === 'APPROVED' ? 'Approve' : 'Reject'} Move-Out Request?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {newStatus === 'APPROVED'
                ? `Are you sure you want to approve ${getTenantName(selectedMoveOut)}'s move-out request?`
                : `Are you sure you want to reject ${getTenantName(selectedMoveOut)}'s move-out request? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {newStatus === 'APPROVED' && (
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                Approving also ends the tenant&apos;s active rent agreement with a prorated final invoice.
              </p>
              {checklistBlocked && (
                <p className="rounded-md bg-amber-50 border border-amber-200 p-2 text-amber-800">
                  The move-out inventory checklist is not signed yet. Tick the override below to approve anyway.
                </p>
              )}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
                Approve even if the move-out checklist isn&apos;t signed (override is logged)
              </label>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleStatusChange();
              }}
              className={newStatus === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-destructive'}
              disabled={updating}
            >
              {updating ? 'Processing...' : newStatus === 'APPROVED' ? 'Approve' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}