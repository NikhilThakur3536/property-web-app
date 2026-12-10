'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { cn } from '@/lib/utils';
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
import { Upload, Search, Edit } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  listUserCharges,
  importUserCharges,
  clearImportMessage,
  clearError,
} from '@/redux/slices/domain/charges'; 
import { AppDispatch, RootState } from '@/redux/store';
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

const effectiveStatus = (c: any): string => {
  if (c.status === 'ACTIVE' && c.toDate && new Date(c.toDate).getTime() < new Date().setHours(0, 0, 0, 0)) return 'EXPIRED';
  return c.status;
};

export default function UserChargesTable() {
  const dispatch = useDispatch<AppDispatch>();
  const currentLang = useSelector((state: RootState) => state.language?.code || 'en');

  const { list: charges, total, loading, importLoading, error, importSuccessMessage } =
    useSelector((state: RootState) => state.userCharge || {});

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const propertyLabel = (p: any) => {
    const name = String(getName(p.name) ?? '');
    const unit = p.unit == null ? '' : String(p.unit);
    if (!unit || name.trim().endsWith(unit)) return name;
    return `${name} - ${unit}`;
  };

  const getName = (nameObj?: { en: string; ar?: string }) =>
    currentLang === 'ar' && nameObj?.ar ? nameObj.ar : nameObj?.en || '—';

  const fetchCharges = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listUserCharges({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          // You can extend with searchKey later if backend supports it
        })
      );
    },
    [dispatch]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchCharges(1);
    }, 500),
    [fetchCharges]
  );

  useEffect(() => {
    fetchCharges(page);
  }, [page, fetchCharges]);

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchCharges(page);
    }
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch, page, fetchCharges]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (importSuccessMessage) {
      toast.success(importSuccessMessage);
      dispatch(clearImportMessage());
      setImportOpen(false);
      setSelectedFile(null);
      fetchCharges(page);
    }
  }, [importSuccessMessage, dispatch, page, fetchCharges]);

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error('Please select a file to import');
      return;
    }

    const result = await dispatch(importUserCharges(selectedFile));

    dispatch(listUserCharges({limit:20,offset:0}))

    if (importUserCharges.rejected.match(result)) {
      toast.error(result.payload || 'Import failed');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.csv')) {
        toast.error('Please upload an Excel (.xlsx) or CSV (.csv) file');
        return;
      }
      setSelectedFile(file);
    }
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Charges</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Upload className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : charges.filter((c: any) => effectiveStatus(c) === 'ACTIVE').length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-100">
              <Badge className="h-8 w-8 rounded-full bg-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : charges.filter((c: any) => effectiveStatus(c) !== 'ACTIVE').length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-orange-100">
              <Badge className="h-8 w-8 rounded-full bg-orange-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="p-4">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-2xl font-bold">Charges</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search charges..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Upload className="h-4 w-4" />
                    Import Charges
                  </Button>
                </DialogTrigger>
                <DialogContent className='max-w-[450px]'>
                  <DialogHeader>
                    <DialogTitle>Import User Charges</DialogTitle>
                    <DialogDescription>
                      Upload an Excel or CSV file containing user charges data.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="grid w-full max-w-sm items-center gap-1.5">
                      <Label htmlFor="charge-file">File</Label>
                      <Input
                        id="charge-file"
                        type="file"
                        accept=".xlsx,.csv"
                        onChange={handleFileChange}
                      />
                      {selectedFile && (
                        <p className="text-sm text-muted-foreground">
                          Selected: <span className="font-medium">{selectedFile.name}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setImportOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleImport}
                      disabled={importLoading || !selectedFile}
                      className="gap-2"
                    >
                      {importLoading ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          Import
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Charge (AED)</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : charges.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      No user charges found
                    </TableCell>
                  </TableRow>
                ) : (
                  charges.map((charge: any) => (
                    <TableRow key={charge.id}>
                      <TableCell className="font-medium">
                        {charge.user
                          ? `${getName(charge.user.firstName)} ${getName(charge.user.lastName)}`
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {charge.property
                          ? propertyLabel(charge.property)
                          : '—'}
                      </TableCell>
                      <TableCell>{getName(charge.building?.name)}</TableCell>
                      <TableCell>{getName(charge.homeService?.title)}</TableCell>
                      <TableCell className="capitalize">{charge.type.toLowerCase()}</TableCell>
                      <TableCell className="font-semibold text-green-700">
                        {charge.charge}
                      </TableCell>
                      <TableCell>
                        {format(new Date(charge.fromDate), 'dd MMM yyyy')} →{' '}
                        {format(new Date(charge.toDate), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell>
                        <Badge variant={effectiveStatus(charge) === 'ACTIVE' ? 'default' : 'secondary'}>
                          {effectiveStatus(charge)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => {
                            // TODO: Open edit modal when implemented
                            toast.info('Edit functionality coming soon');
                          }}
                        >
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-6 px-4 pb-4">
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