'use client';

import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

// Define a type for our settings for type safety
type CompanySettings = {
  companyName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  logoPreview: string | null;
};

export default function SettingsPage() {
  const { toast } = useToast();
  
  // Initialize state from localStorage or use defaults
  const [settings, setSettings] = useState<CompanySettings>({
    companyName: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
    logoPreview: null,
  });
  
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem('companySettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      } else {
        // If nothing in storage, use default values
        setSettings({
          companyName: 'EDIFICE Construction',
          address: '123 Innovation Drive, Metropolis',
          contactEmail: 'contact@edifice.com',
          contactPhone: '+1 (555) 123-4567',
          logoPreview: 'https://picsum.photos/seed/logo/200/200',
        });
      }
    } catch (error) {
        console.error("Failed to parse settings from localStorage", error);
    }
    setIsLoaded(true);
  }, []);

  const handleInputChange = (field: keyof CompanySettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logoPreview: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChanges = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      localStorage.setItem('companySettings', JSON.stringify(settings));
      toast({
        title: 'Settings Saved',
        description: 'Your company settings have been updated.',
      });
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
      toast({
        variant: "destructive",
        title: 'Save Failed',
        description: 'Could not save settings.',
      });
    }
  };

  if (!isLoaded) {
    return <div>Loading settings...</div>
  }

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
                value={settings.companyName}
                onChange={(e) => handleInputChange('companyName', e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="logo">Company Logo</Label>
              <div className='flex items-center gap-4'>
                <Avatar className='h-16 w-16 rounded-md'>
                    <AvatarImage src={settings.logoPreview || undefined} alt='Company Logo' className='rounded-md' />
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
                value={settings.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-phone">Contact Phone</Label>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={settings.contactPhone}
                  onChange={(e) => handleInputChange('contactPhone', e.target.value)}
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
