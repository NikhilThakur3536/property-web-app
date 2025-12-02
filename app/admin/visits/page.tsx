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
import { Search, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { AppDispatch, RootState } from '@/redux/store';
import { listVisits, editVisitStatus } from '@/redux/actions/domain/visit';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';

const ITEMS_PER_PAGE = 10;

export default function VisitsTable() {
  const dispatch = useDispatch<AppDispatch>();

  // Redux state
  const { visits, count, loading, actionLoading, error } = useSelector(
    (state: RootState) => state.visit || {}
  );

  console.log("visits",visits)

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  // Local state
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  // Fetch visits
  const fetchVisits = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listVisits({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchVisits(1, term);
    }, 500),
    [fetchVisits]
  );

  // Initial load + page/search changes
  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchVisits(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchVisits]);

  // Error toast
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  // Handle status change
  const handleStatusChange = async (visitId: string, status: 'APPROVED' | 'REJECTED') => {
    const result = await dispatch(editVisitStatus({ visitId, approvalStatus: status }));

    if (editVisitStatus.fulfilled.match(result)) {
      toast.success(`Visit ${status.toLowerCase()} successfully`);
    } else {
      toast.error(result.payload || 'Failed to update visit status');
    }
  };

  // Helper: get localized name
  const getName = (nameObj?: { en?: string; ar?: string } | string): string => {
    if (!nameObj) return '—';
    if (typeof nameObj === 'string') return nameObj;
    return currentLang === 'ar' && nameObj.ar ? nameObj.ar : nameObj.en || '—';
  };

  // Helper: badge variants
  const getApprovalBadgeVariant = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'default'; // green
      case 'REJECTED':
        return 'destructive';
      case 'PENDING':
      default:
        return 'secondary';
    }
  };

  const getEventBadgeVariant = (status: string) => {
    switch (status) {
      case 'UPCOMING':
        return 'outline';
      case 'ONGOING':
        return 'default';
      case 'PREVIOUS':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Visits</p>
              <p className="text-3xl font-bold">
                {loading ? <Skeleton className="h-9 w-20" /> : count}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-3xl font-bold">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'PENDING').length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Approved</p>
              <p className="text-3xl font-bold text-green-600">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'APPROVED').length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Rejected</p>
              <p className="text-3xl font-bold text-red-600">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'REJECTED').length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Visitor Logs</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search visitors, buildings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-80"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Visitor</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Guests</TableHead>
                  <TableHead>Approval</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : visits?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      No visits found
                    </TableCell>
                  </TableRow>
                ) : (
                  visits?.map((visit) => (
                    <TableRow key={visit.id}>
                      <TableCell className="font-medium">
                        {getName(visit.visiterName)}
                      </TableCell>
                      <TableCell>{visit.visitorMobileNumber || '—'}</TableCell>
                      <TableCell>
                        <div>
                          <div>{getName(visit.building?.name)}</div>
                          <div className="text-xs text-muted-foreground">
                            {getName(visit.buildingTower?.name)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getName(visit.visitPurpose?.name) || '—'}</TableCell>
                      <TableCell>
                        {new Date(visit.date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell>{visit.noOfAccompanyingPersons}</TableCell>
                      <TableCell>
                        <Badge variant={getApprovalBadgeVariant(visit.approvalStatus)}>
                          {visit.approvalStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getEventBadgeVariant(visit.eventStatus)}>
                          {visit.eventStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {visit.approvalStatus === 'PENDING' && (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              disabled={actionLoading}
                              onClick={() => handleStatusChange(visit.id, 'APPROVED')}
                              className="gap-1"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={actionLoading}
                              onClick={() => handleStatusChange(visit.id, 'REJECTED')}
                              className="gap-1"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-6 flex justify-center">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage(page - 1);
                    }}
                    className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink
                      href="#"
                      isActive={p === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(p);
                      }}
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) setPage(page + 1);
                    }}
                    className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}