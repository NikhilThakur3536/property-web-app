'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Plus, Megaphone, Image as ImageIcon, X } from 'lucide-react';
import { toast } from 'sonner';

import {
  listAdvertisements,
  createAdvertisement,
} from '@/redux/actions/domain/advertisement';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { uploadMediaDomain } from '@/redux/actions/domain/media';

import { AppDispatch, RootState } from '@/redux/store';

const ITEMS_PER_PAGE = 20;

export default function AdvertisementsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    advertisements = [],
    totalCount = 0,
    loading = false,
    creating = false,
    error = null,
    hasMore = true,
  } = useSelector((state: RootState) => state.advertisement || {});

  const { buildings = [], loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || {}
  );

  const mediaState = useSelector((state: RootState) => state.media || {});
  const { files: uploadedMediaList = [], loading: mediaLoading } = mediaState;

  const [searchTerm, setSearchTerm] = useState('');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [openAddDialog, setOpenAddDialog] = useState(false);

  // Add form state
  const [formData, setFormData] = useState({
    buildingId: '',
    mediaFile: null as File | null,
    uploadedMediaId: '',
    priority: '1',
    title: '',
    description: '',
  });

  // Metrics
  const activeCount = advertisements.filter(ad => ad.status === 'ACTIVE').length;

  // Fetch buildings
  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
  }, [dispatch]);

  // Sync latest uploaded media
  useEffect(() => {
    if (uploadedMediaList.length > 0) {
      const latest = uploadedMediaList[uploadedMediaList.length - 1];
      setFormData(prev => ({ ...prev, uploadedMediaId: latest.id }));
      toast.success('Image uploaded successfully');
    }
  }, [uploadedMediaList]);

  // Handle file selection + auto upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormData(prev => ({
      ...prev,
      mediaFile: file,
      uploadedMediaId: '',
    }));

    dispatch(uploadMediaDomain({ files: [file] }));
  };

  // Submit new advertisement
  const handleSubmit = async () => {
    if (!formData.buildingId) return toast.error('Please select a building');
    if (!formData.uploadedMediaId) return toast.error('Please upload an image');
    if (!formData.title.trim()) return toast.error('Title is required');

    const result = await dispatch(
      createAdvertisement({
        buildingId: formData.buildingId,
        mediaId: formData.uploadedMediaId,
        priority: parseInt(formData.priority),
        title: formData.title.trim(),
        description: formData.description.trim(),
      })
    );

    if (createAdvertisement.fulfilled.match(result)) {
      toast.success('Advertisement created successfully!');
      setOpenAddDialog(false);
      resetForm();
      dispatch(listAdvertisements({ limit: 20, offset: 0 }));
    }
  };

  const resetForm = () => {
    setFormData({
      buildingId: '',
      mediaFile: null,
      uploadedMediaId: '',
      priority: '1',
      title: '',
      description: '',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Fetch advertisements
  const fetchAdvertisements = useCallback(
    async (reset = false) => {
      const offset = reset ? 0 : advertisements.length;
      if (!reset && !hasMore) return;
      if (!reset) setIsLoadingMore(true);

      await dispatch(
        listAdvertisements({
          limit: ITEMS_PER_PAGE,
          offset,
          searchKey: searchTerm.trim() || undefined,
        })
      );

      if (!reset) setIsLoadingMore(false);
    },
    [dispatch, advertisements.length, hasMore, searchTerm]
  );

  // Search + Load More
  useEffect(() => {
    const debounced = debounce(() => {
      fetchAdvertisements(true);
    }, 600);
    debounced();
    return () => debounced.cancel();
  }, [searchTerm]);

  useEffect(() => {
    fetchAdvertisements(true);
  }, [dispatch]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop >= document.documentElement.offsetHeight - 1000) {
        if (!loading && !isLoadingMore && hasMore) {
          fetchAdvertisements();
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, isLoadingMore, hasMore, fetchAdvertisements]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error, dispatch]);

  return (
    <div className="space-y-8 p-6 w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Advertisements</h1>
          <p className="text-muted-foreground">Manage promotional banners and ads</p>
        </div>

        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search title or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full sm:w-80"
            />
          </div>

          <Dialog open={openAddDialog} onOpenChange={setOpenAddDialog}>
            <DialogTrigger asChild>
              <Button onClick={() => setOpenAddDialog(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Plus className="h-4 w-4" />
                New Ad
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Advertisement</DialogTitle>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Building */}
                <div className="space-y-2">
                  <Label>Building *</Label>
                  <Select value={formData.buildingId} onValueChange={(v) => setFormData(prev => ({ ...prev, buildingId: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder={buildingsLoading ? "Loading buildings..." : "Select building"} />
                    </SelectTrigger>
                    <SelectContent>
                      {buildings.map((b: any) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name?.en || b.name?.ar || 'Unnamed Building'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Media Upload */}
                <div className="space-y-2">
                  <Label>Image *</Label>
                  <div className="border-2 border-dashed rounded-lg p-8 text-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                      id="ad-media"
                      disabled={mediaLoading}
                    />
                    <label htmlFor="ad-media" className="cursor-pointer">
                      {formData.mediaFile ? (
                        <div className="space-y-3">
                          <img
                            src={URL.createObjectURL(formData.mediaFile)}
                            alt="Preview"
                            className="mx-auto max-h-48 rounded-lg object-cover"
                          />
                          <p className="text-sm text-muted-foreground">{formData.mediaFile.name}</p>
                        </div>
                      ) : (
                        <div>
                          <div className="mx-auto w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-3">
                            <ImageIcon className="h-8 w-8 text-gray-500" />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {mediaLoading ? 'Uploading...' : 'Click to upload image'}
                          </p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {/* Priority */}
                <div className="space-y-2">
                  <Label>Priority *</Label>
                  <Select value={formData.priority} onValueChange={(v) => setFormData(prev => ({ ...prev, priority: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map(p => (
                        <SelectItem key={p} value={p.toString()}>Priority {p} {p === 1 && '(Highest)'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Title & Description */}
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter advertisement title"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description..."
                    rows={4}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => { setOpenAddDialog(false); resetForm(); }}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={creating || mediaLoading || !formData.uploadedMediaId}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {creating ? 'Creating...' : 'Create Advertisement'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-4xl font-bold">{loading && advertisements.length === 0 ? <Skeleton className="h-10 w-20 inline-block" /> : totalCount}</span>
            </div>
            <div className="p-4 rounded-xl bg-purple-100"><Megaphone className="h-8 w-8 text-purple-700" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <span className="text-sm text-muted-foreground">Active</span>
              <p className="text-4xl font-bold text-green-600">{activeCount}</p>
            </div>
            <div className="p-4 rounded-xl bg-green-100"><Megaphone className="h-8 w-8 text-green-700" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <span className="text-sm text-muted-foreground">Inactive</span>
              <p className="text-4xl font-bold text-gray-500">{totalCount - activeCount}</p>
            </div>
            <div className="p-4 rounded-xl bg-gray-100"><Megaphone className="h-8 w-8 text-gray-600" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Advertisement Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading && advertisements.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton className="h-64 w-full rounded-t-lg" /><CardContent className="p-6 space-y-3"><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-full" /></CardContent></Card>
          ))
        ) : advertisements.length === 0 ? (
          <div className="col-span-full text-center py-20">
            <Megaphone className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-lg font-medium">No advertisements yet</p>
            <p className="text-sm text-muted-foreground">Create your first one to get started!</p>
          </div>
        ) : (
          advertisements.map((ad) => (
            <Card key={ad.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="relative aspect-video">
                {ad.media?.url ? (
                  <img src={ad.media.url} alt={ad.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full bg-gray-200">
                    <ImageIcon className="h-16 w-16 text-gray-400" />
                  </div>
                )}
                <Badge className="absolute top-3 right-3" variant={ad.status === 'ACTIVE' ? 'default' : 'secondary'}>
                  {ad.status}
                </Badge>
                <Badge variant="outline" className="absolute bottom-3 left-3 bg-white/90">
                  Priority {ad.priority}
                </Badge>
              </div>
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-2">{ad.title}</h3>
                {ad.description && <p className="text-sm text-muted-foreground line-clamp-2">{ad.description}</p>}
                <div className="flex justify-between text-xs text-muted-foreground mt-4">
                  <span>{new Date(ad.createdAt).toLocaleDateString()}</span>
                  <span>Building: {ad.buildingId.slice(0, 8)}...</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {isLoadingMore && <div className="text-center py-8">Loading more...</div>}
      {!hasMore && advertisements.length > 0 && <div className="text-center py-8 text-muted-foreground">No more advertisements</div>}
    </div>
  );
}