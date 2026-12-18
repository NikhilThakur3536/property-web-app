// 'use client';

// import { useState, useEffect, useCallback } from 'react';
// import { useDispatch, useSelector } from 'react-redux';
// import { debounce } from 'lodash';
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from '@/components/ui/table';
// import { Input } from '@/components/ui/input';
// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Skeleton } from '@/components/ui/skeleton';
// import { Search, Home, CheckCircle, XCircle } from 'lucide-react';
// import {
//   AlertDialog,
//   AlertDialogAction,
//   AlertDialogCancel,
//   AlertDialogContent,
//   AlertDialogDescription,
//   AlertDialogFooter,
//   AlertDialogHeader,
//   AlertDialogTitle,
// } from '@/components/ui/alert-dialog';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import { toast } from 'sonner';
// import { listMoveIns, updateMoveIn } from '@/redux/actions/domain/moveIn';
// import { AppDispatch, RootState } from '@/redux/store';
// import { listDomainBuildings } from '@/redux/actions/domainBuilding';
// import {
//   Pagination,
//   PaginationContent,
//   PaginationItem,
//   PaginationLink,
//   PaginationPrevious,
//   PaginationNext,
// } from '@/components/ui/pagination';
// import { format } from 'date-fns';

// const ITEMS_PER_PAGE = 10;

// export default function MoveInsTable() {
//   const dispatch = useDispatch<AppDispatch>();

//   const { moveIns, count, loading, updating, error, updateError } = useSelector(
//     (state: RootState) => state.moveIn || {}
//   );

//   const { buildings, loading: buildingsLoading } = useSelector(
//     (state: RootState) => state.domainBuilding || { buildings: [] }
//   );

//   const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

//   const [searchTerm, setSearchTerm] = useState('');
//   const [page, setPage] = useState(1);
//   const [filterBuildingId, setFilterBuildingId] = useState<string>('');
//   const [selectedMoveIn, setSelectedMoveIn] = useState<any>(null);
//   const [statusDialogOpen, setStatusDialogOpen] = useState(false);
//   const [newStatus, setNewStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED');

//   // Stats
//   const pendingCount = moveIns.filter(m => m.moveInStatus === 'PENDING').length;
//   const approvedCount = moveIns.filter(m => m.moveInStatus === 'APPROVED').length;
//   const rejectedCount = moveIns.filter(m => m.moveInStatus === 'REJECTED').length;
//   const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

//   useEffect(()=>{
//       dispatch(listDomainBuildings({limit:20,offset:0}))
//     },[dispatch])
  
//     useEffect(() => {
//       if (buildings.length > 0 && !filterBuildingId) {
//         setFilterBuildingId(buildings[0].id);
//       }
//     }, [buildings]);
  
//   const fetchMoveIns = useCallback(
//     (currentPage: number, search?: string) => {
//       dispatch(
//         listMoveIns({
//           limit: ITEMS_PER_PAGE,
//           offset: (currentPage - 1) * ITEMS_PER_PAGE,
//           searchKey: search?.trim() || undefined,
//         })
//       );
//     },
//     [dispatch]
//   );

//   const debouncedSearch = useCallback(
//     debounce((term: string) => {
//       setPage(1);
//       fetchMoveIns(1, term);
//     }, 500),
//     [fetchMoveIns]
//   );

//   useEffect(() => {
//     if (searchTerm.trim()) {
//       debouncedSearch(searchTerm.trim());
//     } else {
//       fetchMoveIns(page);
//     }
//     return () => debouncedSearch.cancel();
//   }, [page, searchTerm, debouncedSearch, fetchMoveIns]);

//   useEffect(() => {
//     if (error) toast.error(error);
//     if (updateError) toast.error(updateError);
//   }, [error, updateError]);

//   const handleStatusChange = async () => {
//     if (!selectedMoveIn) return;

//     const result = await dispatch(
//       updateMoveIn({
//         moveInId: selectedMoveIn.id,
//         moveInStatus: newStatus,
//       })
//     );

//     if (updateMoveIn.fulfilled.match(result)) {
//       toast.success(`Move-in request ${newStatus.toLowerCase()} successfully!`);
//       setStatusDialogOpen(false);
//       setSelectedMoveIn(null);
//     }
//   };

//   const openStatusDialog = (moveIn: any, status: 'APPROVED' | 'REJECTED') => {
//     setSelectedMoveIn(moveIn);
//     setNewStatus(status);
//     setStatusDialogOpen(true);
//   };

//   const getTenantName = (moveIn: any): string => {
//     const first = currentLang === 'ar' && moveIn?.user?.firstName?.ar
//       ? moveIn.user.firstName.ar
//       : moveIn?.user?.firstName?.en || '';
//     const last = currentLang === 'ar' && moveIn?.user?.lastName?.ar
//       ? moveIn.user.lastName.ar
//       : moveIn?.user?.lastName?.en || '';
//     return `${first} ${last}`.trim() || '—';
//   };

//   return (
//     <div className="space-y-4 p-4 sm:p-5">
//       {/* Stats Cards - 3 Cards like Landlords */}
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//         <Card className="border-0 shadow-sm">
//           <CardContent className="flex items-center justify-between p-4">
//             <div className="flex flex-col">
//               <span className="text-sm text-muted-foreground">Total Requests</span>
//               <span className="text-2xl font-bold">
//                 {loading ? <Skeleton className="h-10 w-24" /> : count}
//               </span>
//             </div>
//             <div className="p-2.5 rounded-xl bg-blue-100">
//               <Home className="h-6 w-6 text-blue-700" />
//             </div>
//           </CardContent>
//         </Card>

//         <Card className="border-0 shadow-sm">
//           <CardContent className="flex items-center justify-between p-4">
//             <div className="flex flex-col">
//               <span className="text-sm text-muted-foreground">Pending</span>
//               <span className="text-2xl font-bold">
//                 {loading ? <Skeleton className="h-10 w-24" /> : pendingCount}
//               </span>
//             </div>
//             <div className="p-2.5 rounded-xl bg-orange-100">
//               <CheckCircle className="h-6 w-6 text-orange-700" />
//             </div>
//           </CardContent>
//         </Card>

//         <Card className="border-0 shadow-sm">
//           <CardContent className="flex items-center justify-between p-4">
//             <div className="flex flex-col">
//               <span className="text-sm text-muted-foreground">Processed</span>
//               <span className="text-2xl font-bold">
//                 {loading ? <Skeleton className="h-10 w-24" /> : approvedCount + rejectedCount}
//               </span>
//             </div>
//             <div className="p-2.5 rounded-xl bg-teal-100">
//               <CheckCircle className="h-6 w-6 text-teal-700" />
//             </div>
//           </CardContent>
//         </Card>
//       </div>

//       <Card>
//         <CardHeader>
//           <div className="flex items-center justify-between">
//             <CardTitle className="text-lg font-semibold">Move-In Requests</CardTitle>
//             <div className="flex items-center gap-3">
//               <div className="relative">
//                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
//                 <Input
//                   placeholder="Search tenants..."
//                   value={searchTerm}
//                   onChange={(e) => setSearchTerm(e.target.value)}
//                   className="pl-10 w-64"
//                 />
//               </div>
//               <Select value={filterBuildingId} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
//               <SelectTrigger className="w-56">
//                 <SelectValue placeholder="All Buildings" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="all">All Buildings</SelectItem>
//                 {buildings.map((building: any) => (
//                   <SelectItem key={building.id} value={building.id}>
//                     {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
//                   </SelectItem>
//                 ))}
//               </SelectContent>
//             </Select>
//             </div>
            
//           </div>
//         </CardHeader>

//         <CardContent>
//           <div className="rounded-md border overflow-hidden">
//             <Table>
//               <TableHeader className="bg-gray-100">
//                 <TableRow>
//                   <TableHead>Tenant</TableHead>
//                   <TableHead>Email</TableHead>
//                   <TableHead>Phone</TableHead>
//                   <TableHead>Move-In Date</TableHead>
//                   <TableHead>Status</TableHead>
//                   <TableHead className="text-right">Actions</TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody>
//                 {loading ? (
//                   Array.from({ length: 5 }).map((_, i) => (
//                     <TableRow key={i}>
//                       <TableCell><Skeleton className="h-4 w-48" /></TableCell>
//                       <TableCell><Skeleton className="h-4 w-40" /></TableCell>
//                       <TableCell><Skeleton className="h-4 w-32" /></TableCell>
//                       <TableCell><Skeleton className="h-4 w-28" /></TableCell>
//                       <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
//                       <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
//                     </TableRow>
//                   ))
//                 ) : moveIns.length === 0 ? (
//                   <TableRow>
//                     <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
//                       No move-in requests found
//                     </TableCell>
//                   </TableRow>
//                 ) : (
//                   moveIns.map((moveIn: any) => (
//                     <TableRow key={moveIn.id}>
//                       <TableCell className="font-medium">{getTenantName(moveIn)}</TableCell>
//                       <TableCell>{moveIn.email || '—'}</TableCell>
//                       <TableCell>{moveIn.phoneNumber || '—'}</TableCell>
//                       <TableCell>
//                         {moveIn.moveInDate ? format(new Date(moveIn.moveInDate), 'dd MMM yyyy') : '—'}
//                       </TableCell>
//                       <TableCell>
//                         <Badge
//                           variant={
//                             moveIn.moveInStatus === 'APPROVED' ? 'default' :
//                             moveIn.moveInStatus === 'REJECTED' ? 'destructive' :
//                             moveIn.moveInStatus === 'PENDING' ? 'secondary' : 'outline'
//                           }
//                         >
//                           {moveIn.moveInStatus}
//                         </Badge>
//                       </TableCell>
//                       <TableCell className="text-right space-x-1">
//                         {moveIn.moveInStatus === 'PENDING' ? (
//                           <>
//                             <Button
//                               size="icon"
//                               variant="ghost"
//                               className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
//                               onClick={() => openStatusDialog(moveIn, 'APPROVED')}
//                               disabled={updating}
//                             >
//                               <CheckCircle className="h-4 w-4 text-white" />
//                             </Button>
//                             <Button
//                               size="icon"
//                               variant="ghost"
//                               className="bg-red-600/70 hover:bg-red-700 rounded-xl"
//                               onClick={() => openStatusDialog(moveIn, 'REJECTED')}
//                               disabled={updating}
//                             >
//                               <XCircle className="h-4 w-4 text-white" />
//                             </Button>
//                           </>
//                         ) : (
//                           <Badge variant="outline">Processed</Badge>
//                         )}
//                       </TableCell>
//                     </TableRow>
//                   ))
//                 )}
//               </TableBody>
//             </Table>
//           </div>
//         </CardContent>

//         {/* Pagination */}
//         <div className="px-4 pb-4">
//           <Pagination>
//             <PaginationContent>
//               <PaginationItem>
//                 <PaginationPrevious
//                   href="#"
//                   onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
//                   className={page === 1 ? 'pointer-events-none opacity-50' : ''}
//                 />
//               </PaginationItem>
//               {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
//                 <PaginationItem key={p}>
//                   <PaginationLink
//                     href="#"
//                     isActive={p === page}
//                     onClick={(e) => { e.preventDefault(); setPage(p); }}
//                   >
//                     {p}
//                   </PaginationLink>
//                 </PaginationItem>
//               ))}
//               <PaginationItem>
//                 <PaginationNext
//                   href="#"
//                   onClick={(e) => { e.preventDefault(); if (page < totalPages) setPage(page + 1); }}
//                   className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
//                 />
//               </PaginationItem>
//             </PaginationContent>
//           </Pagination>
//         </div>
//       </Card>

//       {/* Status Update Confirmation */}
//       <AlertDialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
//         <AlertDialogContent>
//           <AlertDialogHeader>
//             <AlertDialogTitle>
//               {newStatus === 'APPROVED' ? 'Approve' : 'Reject'} Move-In Request?
//             </AlertDialogTitle>
//             <AlertDialogDescription>
//               {newStatus === 'APPROVED'
//                 ? `Are you sure you want to approve ${getTenantName(selectedMoveIn)}'s move-in request?`
//                 : `Are you sure you want to reject ${getTenantName(selectedMoveIn)}'s move-in request? This action cannot be undone.`}
//             </AlertDialogDescription>
//           </AlertDialogHeader>
//           <AlertDialogFooter>
//             <AlertDialogCancel>Cancel</AlertDialogCancel>
//             <AlertDialogAction
//               onClick={handleStatusChange}
//               className={newStatus === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-destructive'}
//               disabled={updating}
//             >
//               {updating ? 'Processing...' : newStatus === 'APPROVED' ? 'Approve' : 'Reject'}
//             </AlertDialogAction>
//           </AlertDialogFooter>
//         </AlertDialogContent>
//       </AlertDialog>
//     </div>
//   );
// }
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
import { Search, Home, CheckCircle, XCircle, Car, PawPrint } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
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

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'cars' | 'pets' | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<any>(null);

  const pendingCount = moveIns.filter(m => m.moveInStatus === 'PENDING').length;
  const approvedCount = moveIns.filter(m => m.moveInStatus === 'APPROVED').length;
  const rejectedCount = moveIns.filter(m => m.moveInStatus === 'REJECTED').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 20, offset: 0 }));
  }, [dispatch]);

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
          buildingId: filterBuildingId || undefined,
        })
      );
    },
    [dispatch, filterBuildingId]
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

  const openDetailsModal = (moveIn: any, type: 'cars' | 'pets') => {
    setSelectedDetails(moveIn);
    setModalType(type);
    setDetailsModalOpen(true);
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
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-white">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Requests</span>
              <span className="text-2xl font-bold text-blue-700">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-blue-100">
              <Home className="h-9 w-9 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-gradient-to-br from-orange-50 to-white">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-2xl font-bold text-orange-700">
                {loading ? <Skeleton className="h-10 w-24" /> : pendingCount}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-orange-100">
              <CheckCircle className="h-9 w-9 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-gradient-to-br from-teal-50 to-white">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Processed</span>
              <span className="text-2xl font-bold text-teal-700">
                {loading ? <Skeleton className="h-10 w-24" /> : approvedCount + rejectedCount}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-teal-100">
              <CheckCircle className="h-9 w-9 text-teal-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4 shadow-sm border border-gray-100">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Move-In Requests</CardTitle>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tenants..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-72 rounded-xl"
                />
              </div>
              <Select value={filterBuildingId} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
                <SelectTrigger className="w-56 rounded-xl">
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
          <div className="rounded-2xl border overflow-hidden shadow-sm">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold">Tenant</TableHead>
                  <TableHead className="font-semibold">Email</TableHead>
                  <TableHead className="font-semibold">Phone</TableHead>
                  <TableHead className="font-semibold">Move-In Date</TableHead>
                  <TableHead className="font-semibold text-center">Cars</TableHead>
                  <TableHead className="font-semibold text-center">Pets</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-52" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-36" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-28 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : moveIns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                      No move-in requests found
                    </TableCell>
                  </TableRow>
                ) : (
                  moveIns.map((moveIn: any) => (
                    <TableRow key={moveIn.id} className="hover:bg-gray-50/80 transition-colors">
                      <TableCell className="font-medium">{getTenantName(moveIn)}</TableCell>
                      <TableCell className="text-muted-foreground">{moveIn.email || '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{moveIn.phoneNumber || '—'}</TableCell>
                      <TableCell>
                        {moveIn.moveInDate ? format(new Date(moveIn.moveInDate), 'dd MMM yyyy') : '—'}
                      </TableCell>

                      <TableCell className="text-center">
                        {moveIn.cars?.length > 0 ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl border-blue-200 hover:bg-blue-50 hover:text-blue-700 transition-all"
                            onClick={() => openDetailsModal(moveIn, 'cars')}
                          >
                            <Car className="mr-1.5 h-4 w-4" />
                            {moveIn.cars.length} Car{moveIn.cars.length > 1 ? 's' : ''}
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-center">
                        {moveIn.pets?.length > 0 ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl border-purple-200 hover:bg-purple-50 hover:text-purple-700 transition-all"
                            onClick={() => openDetailsModal(moveIn, 'pets')}
                          >
                            <PawPrint className="mr-1.5 h-4 w-4" />
                            {moveIn.pets.length} Pet{moveIn.pets.length > 1 ? 's' : ''}
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={
                            moveIn.moveInStatus === 'APPROVED' ? 'default' :
                            moveIn.moveInStatus === 'REJECTED' ? 'destructive' :
                            moveIn.moveInStatus === 'PENDING' ? 'secondary' : 'outline'
                          }
                          className="font-medium"
                        >
                          {moveIn.moveInStatus}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right space-x-2">
                        {moveIn.moveInStatus === 'PENDING' ? (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                              onClick={() => openStatusDialog(moveIn, 'APPROVED')}
                              disabled={updating} aria-label="Approve" title="Approve">
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-red-600 hover:bg-red-700 text-white rounded-xl"
                              onClick={() => openStatusDialog(moveIn, 'REJECTED')}
                              disabled={updating} aria-label="Remove" title="Remove">
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline" className="rounded-full">Processed</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        <div className="px-4 pb-6 pt-2">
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

      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-2xl rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl">
              {modalType === 'cars' ? (
                <>
                  <Car className="h-7 w-7 text-blue-600" />
                  Vehicle Details
                </>
              ) : (
                <>
                  <PawPrint className="h-7 w-7 text-purple-600" />
                  Pet Details
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {modalType === 'cars' && selectedDetails?.cars?.length > 0 && (
              <div className="grid gap-4">
                {selectedDetails.cars.map((car: any, idx: number) => (
                  <Card key={idx} className="border border-blue-100 bg-blue-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        Vehicle {idx + 1}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4 text-sm">
                      <div><span className="text-muted-foreground">Type:</span> <span className="font-medium">{car.carType}</span></div>
                      <div><span className="text-muted-foreground">Color:</span> <span className="font-medium">{car.carColor}</span></div>
                      <div className="col-span-2"><span className="text-muted-foreground">Plate Number:</span> <span className="font-mono font-medium">{car.carPlateNumber}</span></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {modalType === 'pets' && selectedDetails?.pets?.length > 0 && (
              <div className="grid gap-4">
                {selectedDetails.pets.map((pet: any, idx: number) => (
                  <Card key={idx} className="border border-purple-100 bg-purple-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        Pet {idx + 1}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div><span className="text-muted-foreground">Type:</span> <span className="font-medium">{pet.petType}</span></div>
                      {pet.microChipNumber && (
                        <div><span className="text-muted-foreground">Microchip:</span> <span className="font-mono">{pet.microChipNumber}</span></div>
                      )}
                      {/* {(pet.petMediaId || pet.vaccineMediaId) && (
                        <div className="pt-2 text-xs text-muted-foreground">
                          Media attached (view in admin if needed)
                        </div>
                      )} */}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {((modalType === 'cars' && !selectedDetails?.cars?.length) ||
              (modalType === 'pets' && !selectedDetails?.pets?.length)) && (
              <p className="text-center text-muted-foreground py-8">No details available.</p>
            )}
          </div>

          <DialogClose asChild>
            <Button className="rounded-xl" variant="outline">Close</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>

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