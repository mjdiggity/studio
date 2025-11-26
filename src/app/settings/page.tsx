'use client';

import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const { toast } = useToast();
  
  // State for all form fields
  const [companyName, setCompanyName] = useState('EDIFICE Construction');
  const [address, setAddress] = useState('123 Innovation Drive, Metropolis');
  const [contactEmail, setContactEmail] = useState('contact@edifice.com');
  const [contactPhone, setContactPhone] = useState('+1 (555) 123-4567');
  const [logoPreview, setLogoPreview] = useState<string | null>('https://picsum.photos/seed/logo/200/200');

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChanges = (event: React.FormEvent) => {
    event.preventDefault();
    // In a real app, you'd send this data to your backend.
    // For this mock, we'll just show a toast.
    console.log('Saving data:', {
        companyName,
        address,
        contactEmail,
        contactPhone,
        logo: logoPreview,
    });

    toast({
      title: 'Settings Saved',
      description: 'Your company settings have been updated.',
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Settings" />
      <Card>
        <CardHeader>
          <CardTitle>Company Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid max-w-2xl gap-6" onSubmit={handleSaveChanges}>
            <div className="grid gap-2">
              <Label htmlFor="company-name">Company Name</Label>
              <Input
                id="company-name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="logo">Company Logo</Label>
              <div className='flex items-center gap-4'>
                <Avatar className='h-16 w-16 rounded-md'>
                    <AvatarImage src={logoPreview || undefined} alt='Company Logo' className='rounded-md' />
                    <AvatarFallback className='rounded-md'>
                        <Building2 className='h-8 w-8' />
                    </AvatarFallback>
                </Avatar>
                 <Input id="logo" type="file" className='max-w-sm' onChange={handleLogoChange} accept="image/*" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company-address">Address</Label>
              <Input
                id="company-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-phone">Contact Phone</Label>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-start">
                <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
