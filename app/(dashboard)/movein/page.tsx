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
import { Input } from '@/components/ui/input';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { listMoveIns, updateMoveIn } from '@/redux/actions/domain/moveIn';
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

export default function MoveInsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { moveIns, count, loading, updating, error, updateError } = useSelector(
    (state: RootState) => state.moveIn || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [selectedMoveIn, setSelectedMoveIn] = useState<any>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED');

  // Stats
  const pendingCount = moveIns.filter(m => m.moveInStatus === 'PENDING').length;
  const approvedCount = moveIns.filter(m => m.moveInStatus === 'APPROVED').length;
  const rejectedCount = moveIns.filter(m => m.moveInStatus === 'REJECTED').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(()=>{
      dispatch(listDomainBuildings({limit:20,offset:0}))
    },[dispatch])
  
    useEffect(() => {
      if (buildings.length > 0 && !filterBuildingId) {
        setFilterBuildingId(buildings[0].id);
      }
    }, [buildings]);
  
  const fetchMoveIns = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listMoveIns({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchMoveIns(1, term);
    }, 500),
    [fetchMoveIns]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchMoveIns(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchMoveIns]);

  useEffect(() => {
    if (error) toast.error(error);
    if (updateError) toast.error(updateError);
  }, [error, updateError]);

  const handleStatusChange = async () => {
    if (!selectedMoveIn) return;

    const result = await dispatch(
      updateMoveIn({
        moveInId: selectedMoveIn.id,
        moveInStatus: newStatus,
      })
    );

    if (updateMoveIn.fulfilled.match(result)) {
      toast.success(`Move-in request ${newStatus.toLowerCase()} successfully!`);
      setStatusDialogOpen(false);
      setSelectedMoveIn(null);
    }
  };

  const openStatusDialog = (moveIn: any, status: 'APPROVED' | 'REJECTED') => {
    setSelectedMoveIn(moveIn);
    setNewStatus(status);
    setStatusDialogOpen(true);
  };

  const getTenantName = (moveIn: any): string => {
    const first = currentLang === 'ar' && moveIn?.user?.firstName?.ar
      ? moveIn.user.firstName.ar
      : moveIn?.user?.firstName?.en || '';
    const last = currentLang === 'ar' && moveIn?.user?.lastName?.ar
      ? moveIn.user.lastName.ar
      : moveIn?.user?.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards - 3 Cards like Landlords */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Requests</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Home className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : pendingCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-orange-100">
              <CheckCircle className="h-8 w-8 text-orange-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Processed</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : approvedCount + rejectedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-100">
              <CheckCircle className="h-8 w-8 text-teal-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Move-In Requests</CardTitle>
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
                  <TableHead>Move-In Date</TableHead>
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
                ) : moveIns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      No move-in requests found
                    </TableCell>
                  </TableRow>
                ) : (
                  moveIns.map((moveIn: any) => (
                    <TableRow key={moveIn.id}>
                      <TableCell className="font-medium">{getTenantName(moveIn)}</TableCell>
                      <TableCell>{moveIn.email || '—'}</TableCell>
                      <TableCell>{moveIn.phoneNumber || '—'}</TableCell>
                      <TableCell>
                        {moveIn.moveInDate ? format(new Date(moveIn.moveInDate), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            moveIn.moveInStatus === 'APPROVED' ? 'default' :
                            moveIn.moveInStatus === 'REJECTED' ? 'destructive' :
                            moveIn.moveInStatus === 'PENDING' ? 'secondary' : 'outline'
                          }
                        >
                          {moveIn.moveInStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        {moveIn.moveInStatus === 'PENDING' ? (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                              onClick={() => openStatusDialog(moveIn, 'APPROVED')}
                              disabled={updating}
                            >
                              <CheckCircle className="h-4 w-4 text-white" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                              onClick={() => openStatusDialog(moveIn, 'REJECTED')}
                              disabled={updating}
                            >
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
              {newStatus === 'APPROVED' ? 'Approve' : 'Reject'} Move-In Request?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {newStatus === 'APPROVED'
                ? `Are you sure you want to approve ${getTenantName(selectedMoveIn)}'s move-in request?`
                : `Are you sure you want to reject ${getTenantName(selectedMoveIn)}'s move-in request? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleStatusChange}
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