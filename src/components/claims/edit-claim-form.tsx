
'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { Claim, SovItem, ClaimItem, Project, Variation } from '@/lib/types';
import { useSov } from '@/hooks/use-sov';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { format, isValid } from 'date-fns';
import { Label } from '../ui/label';
import { Upload } from 'lucide-react';
import Image from 'next/image';

interface EditClaimFormProps {
  claim: Claim;
  onSave: (updatedClaim: Claim) => void;
  project: Project;
  variations: Variation[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
  
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

const ContractSummary = ({ project, variations, claim, totals, allClaims, processedItems, sovItems, approvedVariationsAsSov }: { project: Project; variations: Variation[]; claim: Claim; totals: any, allClaims: Claim[], processedItems: any[], sovItems: SovItem[], approvedVariationsAsSov: any[] }) => {
    const approvedVariationsTotal = useMemo(() => {
        return variations
            .filter(v => v.status === 'Approved')
            .reduce((sum, v) => sum + v.value, 0);
    }, [variations]);

    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    const {
        previousOriginal,
        previousVariations,
        thisClaimOriginal,
        thisClaimVariations
    } = useMemo(() => {
        const result = {
            previousOriginal: 0,
            previousVariations: 0,
            thisClaimOriginal: 0,
            thisClaimVariations: 0
        };

        const previousClaimItems = allClaims
            .filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo)
            .flatMap(c => c.claimItems || []);

        const isSovItem = (id: string) => sovItems.some(si => si.id === id);
        const isVariationItem = (id: string) => approvedVariationsAsSov.some(v => v.id === id);

        previousClaimItems.forEach(item => {
            if (isSovItem(item.id)) {
                result.previousOriginal += item.thisPeriod || 0;
            } else if (isVariationItem(item.id)) {
                result.previousVariations += item.thisPeriod || 0;
            }
        });

        processedItems.forEach(item => {
             if (isSovItem(item.id)) {
                result.thisClaimOriginal += item.thisPeriod || 0;
            } else if (isVariationItem(item.id)) {
                result.thisClaimVariations += item.thisPeriod || 0;
            }
        });

        return result;
    }, [allClaims, claim.claimNo, processedItems, sovItems, approvedVariationsAsSov]);

    const previousClaimsValue = previousOriginal + previousVariations;

    const retentionOnPrevious = previousClaimsValue * (claim.retentionPercentage / 100);
    const retentionOnThisClaim = totals.thisPeriod * (claim.retentionPercentage / 100);
    
    const revisedContractPlusPrevious = previousClaimsValue + totals.thisPeriod;
    const gstOnThisClaim = (totals.thisPeriod - retentionOnThisClaim) * 0.10;
    const totalForThisClaim = (totals.thisPeriod - retentionOnThisClaim) + gstOnThisClaim;

    return (
        <div className="mb-6 rounded-lg border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className='min-w-[200px]'></TableHead>
                        <TableHead className="text-right">Contract</TableHead>
                        <TableHead className="text-right">Previously Approved</TableHead>
                        <TableHead className="text-right">This Claim</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell className='font-medium'>Original Contract</TableCell>
                        <TableCell className="text-right">{formatCurrency(project.contractTotal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(previousOriginal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(thisClaimOriginal)}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell className='font-medium'>Approved Variations</TableCell>
                        <TableCell className="text-right">{formatCurrency(approvedVariationsTotal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(previousVariations)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(thisClaimVariations)}</TableCell>
                    </TableRow>
                    <TableRow className="font-semibold bg-muted/30">
                        <TableCell>Revised Contract</TableCell>
                        <TableCell className="text-right">{formatCurrency(revisedContractValue)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(previousClaimsValue)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell className='font-medium'>Cash Retention ({claim.retentionPercentage}%)</TableCell>
                        <TableCell className="text-right">({formatCurrency(revisedContractPlusPrevious * (claim.retentionPercentage / 100))})</TableCell>
                        <TableCell className="text-right">({formatCurrency(retentionOnPrevious)})</TableCell>
                        <TableCell className="text-right">({formatCurrency(retentionOnThisClaim)})</TableCell>
                    </TableRow>
                     <TableRow>
                        <TableCell className='font-medium'>GST (10%)</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                        <TableCell className="text-right">{formatCurrency(gstOnThisClaim)}</TableCell>
                    </TableRow>
                    <TableRow className="font-bold text-base bg-muted/50">
                        <TableCell>TOTAL</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                        <TableCell className="text-right">{formatCurrency(totalForThisClaim)}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
};


export function EditClaimForm({ claim: initialClaim, onSave, project, variations }: EditClaimFormProps) {
  const [claim, setClaim] = useState<Claim>(initialClaim);
  const { sovItems } = useSov(claim.projectId);
  const { toast } = useToast();
  const router = useRouter();
  const [allClaims, setAllClaims] = useState<Claim[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    if(project.id) {
        const savedClaimsRaw = localStorage.getItem(`claims_${project.id}`);
        const claims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];
        setAllClaims(claims);
    }
  }, [project.id]);


  const approvedVariationsAsSov = useMemo(() => {
      return variations
          .filter(v => v.status === 'Approved')
          .map(v => ({
              id: v.id,
              projectId: v.projectId,
              description: `${v.voNo}: ${v.description}`,
              value: v.value,
          }));
  }, [variations]);

  const allClaimableItems = useMemo(() => [...sovItems, ...approvedVariationsAsSov], [sovItems, approvedVariationsAsSov]);

  const getPreviouslyClaimedValue = useCallback((itemId: string): number => {
    return allClaims
        .filter(c => c.status === 'Approved' && c.claimNo < initialClaim.claimNo)
        .flatMap(c => c.claimItems || [])
        .filter(ci => ci.id === itemId)
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
  }, [allClaims, initialClaim.claimNo]);

  // This state will hold the live values from the input fields
  const [localClaimItems, setLocalClaimItems] = useState<ClaimItem[]>([]);

  useEffect(() => {
    // This effect runs when the component mounts or when dependencies change.
    // It initializes the local state for editing the claim items.
    if (allClaims.length > 0 && allClaimableItems.length > 0) {
        setLocalClaimItems(
            allClaimableItems.map(item => {
                const existingClaimItem = initialClaim.claimItems?.find(ci => ci.id === item.id);
                // If an item for this SOV/Variation already exists in the current draft claim, use it.
                if (existingClaimItem) return existingClaimItem;

                // Otherwise, create a new one, calculating the 'previous' amount.
                const previouslyClaimedValue = getPreviouslyClaimedValue(item.id);
                const totalCompleted = previouslyClaimedValue; // Initially, total completed is just what was previously claimed.
                const percentage = item.value > 0 ? (totalCompleted / item.value) * 100 : 0;

                return {
                    id: item.id,
                    claimId: initialClaim.id,
                    descriptionOfWork: item.description,
                    total: item.value,
                    previous: previouslyClaimedValue,
                    thisPeriod: 0, // This starts at 0 for the new claim.
                    totalCompleted: totalCompleted,
                    percentage: percentage,
                    balance: item.value - totalCompleted,
                };
            })
        );
    } else if (allClaimableItems.length > 0) {
        // Fallback for first claim where allClaims might be empty initially
        setLocalClaimItems(allClaimableItems.map(item => ({
            id: item.id,
            claimId: initialClaim.id,
            descriptionOfWork: item.description,
            total: item.value,
            previous: 0,
            thisPeriod: 0,
            totalCompleted: 0,
            percentage: 0,
            balance: item.value,
        })));
    }
  }, [allClaimableItems, allClaims, initialClaim, getPreviouslyClaimedValue]);

  
 const handlePercentageChange = (itemId: string, percentageStr: string) => {
    const percentage = parseFloat(percentageStr);
    setLocalClaimItems(prevItems =>
      prevItems.map(item =>
        item.id === itemId
          ? { ...item, percentage: isNaN(percentage) ? undefined : percentage }
          : item
      )
    );
 };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setClaim(prev => ({ ...prev, photoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };


 const processedItems = useMemo(() => {
    return localClaimItems.map(localItem => {
        const itemMaster = allClaimableItems.find(i => i.id === localItem.id);
        if (!itemMaster) return localItem; // Should not happen

        // Use the raw percentage from the input if it exists, otherwise calculate from previous values
        const percentage = localItem.percentage === undefined 
            ? (localItem.total > 0 ? (localItem.totalCompleted / localItem.total) * 100 : 0)
            : localItem.percentage;

        const newTotalCompleted = (itemMaster.value * percentage) / 100;
        const thisPeriodValue = Math.max(0, newTotalCompleted - localItem.previous);
        const finalTotalCompleted = localItem.previous + thisPeriodValue;
        const balance = itemMaster.value - finalTotalCompleted;
        
        let balancePercentage = 100;
        if(itemMaster.value > 0) {
            balancePercentage = 100 - ((finalTotalCompleted / itemMaster.value) * 100);
        }

        return {
            ...localItem,
            descriptionOfWork: itemMaster.description,
            total: itemMaster.value,
            thisPeriod: thisPeriodValue,
            totalCompleted: finalTotalCompleted,
            balance: balance,
            balancePercentage: balancePercentage,
            percentage: localItem.percentage, // Keep the raw percentage for the input
        };
    });
}, [localClaimItems, allClaimableItems]);


  const totals = useMemo(() => {
    const summary = processedItems.reduce((acc, item) => {
      acc.total += item.total || 0;
      acc.previous += item.previous || 0;
      acc.thisPeriod += item.thisPeriod || 0;
      acc.totalCompleted += item.totalCompleted || 0;
      acc.balance += item.balance || 0;
      return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, totalCompleted: 0, balance: 0 });

    return summary;
  }, [processedItems]);

  const handleSave = (newStatus: 'Draft' | 'Approved') => {
    const updatedClaimItems = processedItems.map(item => {
        // Recalculate final percentage based on the definite totalCompleted value
        const finalPercentage = item.total > 0 ? (item.totalCompleted / item.total) * 100 : 0;
        return {
            id: item.id,
            claimId: claim.id,
            descriptionOfWork: item.descriptionOfWork,
            total: item.total,
            previous: item.previous,
            thisPeriod: item.thisPeriod,
            totalCompleted: item.totalCompleted,
            percentage: finalPercentage, // Save the calculated, non-raw percentage
            balance: item.balance
        }
    });
    const updatedClaim = { ...claim, claimItems: updatedClaimItems, status: newStatus };
    onSave(updatedClaim);
    toast({
      title: `Claim ${newStatus}`,
      description: `Your progress claim has been successfully updated.`,
    });
    router.push(`/projects/${claim.projectId}/claims`);
  };

  const isDraft = claim.status === 'Draft';
  
  const renderTableRows = (itemsToRender: typeof processedItems, subtotal: number) => (
    <>
      {itemsToRender.map((item) => {
        const isOverclaimed = item.totalCompleted > item.total;
        return (
            <TableRow key={item.id}>
            <TableCell>{item.descriptionOfWork}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.previous)}</TableCell>
            <TableCell className="text-right w-[120px]">
                <div className='relative'>
                <Input
                    type="number"
                    value={item.percentage === undefined ? '' : item.percentage}
                    onChange={(e) => handlePercentageChange(item.id, e.target.value)}
                    className={cn("h-8 pr-6 text-right", isOverclaimed && "border-destructive ring-destructive ring-1")}
                    disabled={!isDraft}
                    min={0}
                    step="0.01"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                </div>
            </TableCell>
            <TableCell className="text-right">{formatCurrency(item.thisPeriod)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.totalCompleted)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.balance)}</TableCell>
            <TableCell className={cn("text-right w-[100px]", isOverclaimed && "text-destructive")}>{item.balancePercentage.toFixed(2)}%</TableCell>
            </TableRow>
        )
      })}
      {itemsToRender.length > 0 && (
        <TableRow className="bg-muted/30 font-semibold">
          <TableCell>Sub-total</TableCell>
          <TableCell className="text-right">{formatCurrency(subtotal)}</TableCell>          
          <TableCell colSpan={6}></TableCell>
        </TableRow>
      )}
    </>
  );

  const processedSovItems = processedItems.filter(item => sovItems.some(si => si.id === item.id));
  const processedVariationItems = processedItems.filter(item => approvedVariationsAsSov.some(v => v.id === item.id));

  const sovSubtotal = processedSovItems.reduce((sum, item) => sum + item.total, 0);
  const variationsSubtotal = processedVariationItems.reduce((sum, item) => sum + item.total, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Claim {formatClaimNo(claim.claimNo)}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <ContractSummary project={project} variations={variations} claim={claim} totals={totals} allClaims={allClaims} processedItems={processedItems} sovItems={sovItems} approvedVariationsAsSov={approvedVariationsAsSov} />
            <div className='flex flex-col gap-2'>
                <Label>Progress Photo</Label>
                <div className='relative aspect-video w-full bg-muted rounded-md border border-dashed flex items-center justify-center'>
                    {claim.photoUrl ? (
                         <Image src={claim.photoUrl} alt="Progress photo" layout="fill" className="object-cover rounded-md" />
                    ) : (
                        <div className='text-center text-muted-foreground'>
                            <p>No photo uploaded</p>
                        </div>
                    )}
                </div>
                {isDraft && (
                    <Button variant="outline" onClick={() => photoInputRef.current?.click()}>
                        <Upload className='mr-2 h-4 w-4' />
                        Upload Photo
                    </Button>
                )}
                 <Input 
                    type="file" 
                    ref={photoInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={handlePhotoUpload} 
                />
            </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[300px]">Description of Work</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Previous</TableHead>
                <TableHead className="text-right w-[150px]">Total Comp. (%)</TableHead>
                <TableHead className="text-right">This Period ($)</TableHead>
                <TableHead className="text-right">Total Completed</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-right">Balance (%)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {processedSovItems.length > 0 && (
                    <TableRow className='bg-secondary hover:bg-secondary'>
                        <TableCell colSpan={8} className="font-bold text-secondary-foreground">Schedule of Values</TableCell>
                    </TableRow>
                )}
                {renderTableRows(processedSovItems, sovSubtotal)}

                {processedVariationItems.length > 0 && (
                     <TableRow className='bg-secondary hover:bg-secondary'>
                        <TableCell colSpan={8} className="font-bold text-secondary-foreground">Approved Variations</TableCell>
                    </TableRow>
                )}
                {renderTableRows(processedVariationItems, variationsSubtotal)}
            </TableBody>
            <TableFooter>
                <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Totals</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.previous)}</TableCell>
                    <TableCell></TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.totalCompleted)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.balance)}</TableCell>
                    <TableCell></TableCell>
                </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
        {isDraft && (
            <>
                <Button onClick={() => handleSave('Draft')}>Save Draft</Button>
                <Button onClick={() => handleSave('Approved')}>Approve Claim</Button>
            </>
        )}
      </CardFooter>
    </Card>
  );
}
