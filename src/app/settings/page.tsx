'use client';

import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2 } from 'lucide-react';
import { useState } from 'react';

export default function SettingsPage() {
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


  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Settings" />
      <Card>
        <CardHeader>
          <CardTitle>Company Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid max-w-2xl gap-6">
            <div className="grid gap-2">
              <Label htmlFor="company-name">Company Name</Label>
              <Input
                id="company-name"
                defaultValue="EDIFICE Construction"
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
                defaultValue="123 Innovation Drive, Metropolis"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  defaultValue="contact@edifice.com"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-phone">Contact Phone</Label>
                <Input
                  id="contact-phone"
                  type="tel"
                  defaultValue="+1 (555) 123-4567"
                />
              </div>
            </div>
            <div className="flex justify-start">
                <Button>Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
