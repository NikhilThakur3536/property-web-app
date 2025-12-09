'use client';

import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Search,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';

const ITEMS_PER_PAGE = 10;

const mockCharges = [
  {
    tenant: {
      id: '555',
      firstName: { ar: 'فاطمة', en: 'Fatima' },
      lastName: { ar: 'الحمادي', en: 'Al Hammadi' },
    },
    building: {
      id: '1111',
      name: { ar: 'مساكن لؤلؤة المها', en: 'Al Maha Pearl Residences' },
    },
    property: {
      id: '1203',
      name: { ar: 'شقة عائلية فاخرة – 1203', en: 'Deluxe Family Apartment – 1203' },
    },
    date: '2026-01-01',
    month: 'January',
    year: '2026',
    dueDate: '2026-01-15',
    type: 'Cooling',
    charge: 1000.0,
    status: 'invoice pending' as const,
  },
  {
    tenant: {
      id: '555',
      firstName: { ar: 'فاطمة', en: 'Fatima' },
      lastName: { ar: 'الحمادي', en: 'Al Hammadi' },
    },
    building: {
      id: '1111',
      name: { ar: 'مساكن لؤلؤة المها', en: 'Al Maha Pearl Residences' },
    },
    property: {
      id: '1203',
      name: { ar: 'شقة عائلية فاخرة – 1203', en: 'Deluxe Family Apartment – 1203' },
    },
    date: '2026-01-01',
    month: 'January',
    year: '2026',
    dueDate: '2026-01-15',
    type: 'Capacity',
    charge: 500.0,
    status: 'invoice pending' as const,
  },
];

type Charge = typeof mockCharges[0];
type StatusType =
  | 'payment done'
  | 'payment pending'
  | 'invoice generated'
  | 'invoice pending'
  | 'delay';

export default function ChargesTable() {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | StatusType>('ALL');

  const currentLang = 'en' as 'en' | 'ar';

  const filteredCharges = useMemo(() => {
    return mockCharges.filter((charge) => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        charge.tenant.firstName[currentLang].toLowerCase().includes(searchLower) ||
        charge.tenant.lastName[currentLang].toLowerCase().includes(searchLower) ||
        charge.building.name[currentLang].toLowerCase().includes(searchLower) ||
        charge.property.name[currentLang].toLowerCase().includes(searchLower) ||
        charge.type.toLowerCase().includes(searchLower) ||
        charge.charge.toString().includes(searchTerm);

      const matchesStatus =
        selectedStatus === 'ALL' || charge.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, selectedStatus, currentLang]);

  const totalCount = filteredCharges.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
  const paginatedData = filteredCharges.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const stats = useMemo(() => {
    return {
      total: mockCharges.length,
      done: 0,
      pending: 0,
      invoiceGen: 0,
      invoicePend: mockCharges.filter((c) => c.status === 'invoice pending').length,
      delay: 0,
    };
  }, []);

  const getStatusVariant = (status: StatusType) => {
    switch (status) {
      case 'payment done':
        return 'bg-green-100 text-green-800';
      case 'payment pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'invoice generated':
        return 'bg-blue-100 text-blue-800';
      case 'invoice pending':
        return 'bg-orange-100 text-orange-800';
      case 'delay':
        return 'bg-red-100 text-red-800';
    }
  };

  const getStatusLabel = (status: StatusType) => {
    const labels: Record<StatusType, string> = {
      'payment done': 'Payment Done',
      'payment pending': 'Payment Pending',
      'invoice generated': 'Invoice Generated',
      'invoice pending': 'Invoice Pending',
      delay: 'Delayed',
    };
    return labels[status];
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString(
      currentLang === 'ar' ? 'ar-EG' : 'en-US',
      { year: 'numeric', month: 'short', day: 'numeric' }
    );
  };

  return (
    <div className="space-y-8 p-6" dir={currentLang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="border-0 shadow-sm h-32">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Charges</p>
              <p className="text-3xl font-bold mt-2">{stats.total}</p>
            </div>
            <div className="p-3 rounded-full bg-indigo-100">
              <Search className="h-8 w-8 text-indigo-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm h-32">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Done</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.done}</p>
            </div>
            <div className="p-3 rounded-full bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm h-32">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Pending</p>
              <p className="text-3xl font-bold text-amber-600 mt-2">{stats.pending}</p>
            </div>
            <div className="p-3 rounded-full bg-amber-100">
              <Clock className="h-8 w-8 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm h-32">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Invoice Pending</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{stats.invoicePend}</p>
            </div>
            <div className="p-3 rounded-full bg-orange-100">
              <FileText className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm h-32">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Delayed</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.delay}</p>
            </div>
            <div className="p-3 rounded-full bg-red-100">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-2xl font-bold">Charges</CardTitle>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by tenant, type, amount..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Select
                value={selectedStatus}
                onValueChange={(val) => setSelectedStatus(val as 'ALL' | StatusType)}
              >
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="payment done">Payment Done</SelectItem>
                  <SelectItem value="payment pending">Payment Pending</SelectItem>
                  <SelectItem value="invoice generated">Invoice Generated</SelectItem>
                  <SelectItem value="invoice pending">Invoice Pending</SelectItem>
                  <SelectItem value="delay">Delayed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Charge (AED)</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      No charges found
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((charge, idx) => (
                    <TableRow key={`${charge.tenant.id}-${charge.type}-${idx}`}>
                      <TableCell className="text-sm">{formatDate(charge.date)}</TableCell>
                      <TableCell className="font-medium">
                        {charge.tenant.firstName[currentLang]} {charge.tenant.lastName[currentLang]}
                      </TableCell>
                      <TableCell>{charge.building.name[currentLang]}</TableCell>
                      <TableCell>{charge.property.name[currentLang]}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{charge.type}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600">
                        AED {charge.charge.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(charge.dueDate)}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusVariant(charge.status)}>
                          {getStatusLabel(charge.status)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) setPage((p) => p - 1);
                      }}
                    />
                  </PaginationItem>
                  {Array.from({ length: totalPages }, (_, i) => (
                    <PaginationItem key={i + 1}>
                      <PaginationLink
                        href="#"
                        isActive={i + 1 === page}
                        onClick={(e) => {
                          e.preventDefault();
                          setPage(i + 1);
                        }}
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page < totalPages) setPage((p) => p + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
