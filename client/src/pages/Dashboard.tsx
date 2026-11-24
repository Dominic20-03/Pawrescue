import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { PageHeading, StatCard, Status, Empty } from '@/components/UI';
import {
  PawPrint,
  ClipboardText,
  Handshake,
  Dog,
  Cat,
  Bird,
  CheckCircle,
  Clock,
  ArrowUpRight,
  MapPin,
  Sparkle
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { DashboardStats, RescueReport, Pet } from '@/types';

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<RescueReport[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [error, setError] = useState('');
  const [_loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      request<DashboardStats>('/dashboard/stats'),
      request<RescueReport[]>('/reports'),
      request<Pet[]>('/pets')
    ])
      .then(([s, r, p]) => {
        setStats(s || {});
        setReports((Array.isArray(r) ? r : []).slice(0, 5));
        setPets((Array.isArray(p) ? p : []).slice(0, 4));
      })
      .catch((e: any) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const speciesCount = pets.reduce((acc: Record<string, number>, p) => {
    const s = (p.species || 'Other').toLowerCase();
    const key = s.includes('dog') ? 'Dogs' : s.includes('cat') ? 'Cats' : s.includes('bird') ? 'Birds' : 'Others';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(speciesCount).map(([name, value]) => ({ name, value }));
  const PIE_COLORS = ['#246c4c', '#366fa3', '#b87b28', '#7252a4'];

  const trendData = [
    { month: 'Jun', rescues: 3, adoptions: 2 },
    { month: 'Jul', rescues: 5, adoptions: 3 },
    { month: 'Aug', rescues: 8, adoptions: 6 },
    { month: 'Sep', rescues: 6, adoptions: 4 },
    { month: 'Oct', rescues: 10, adoptions: 7 },
    { month: 'Nov', rescues: stats?.reports || 12, adoptions: stats?.completedAdoptions || 8 }
  ];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="MISSION CONTROL & ANALYTICS"
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Friend'}`}
        subtitle="Real-time oversight of community rescues, shelter capacity, and pet adoption progress."
        action="Meet Pets"
        onAction={() => (location.hash = '/pets')}
        secondaryAction="Report Rescue"
        onSecondaryAction={() => (location.hash = '/reports')}
      />

      {error && (
        <div className="p-4 rounded-lg bg-destructive/15 text-destructive text-sm font-medium">
          {error}
        </div>
      )}

      {/* Hero Impact Card */}
      <Card className="relative overflow-hidden border-primary/20 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white shadow-xl">
        <div className="p-8 md:p-10 relative z-10 max-w-2xl">
          <Badge variant="outline" className="text-emerald-300 border-emerald-600 bg-emerald-900/40 gap-1.5 mb-3 text-xs">
            <Sparkle className="h-3 w-3" />
            <span>COMMUNITY ANIMAL RESCUE NETWORK</span>
          </Badge>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-snug mb-3">
            Every rescued animal deserves<br />a second chance at happiness.
          </h2>
          <p className="text-emerald-100/80 text-sm md:text-base leading-relaxed mb-6">
            Coordinating emergency field dispatches, veterinary treatments, and forever family placements across the community.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="bg-white text-emerald-950 hover:bg-emerald-50 gap-2 font-semibold shadow-md"
              onClick={() => (location.hash = '/reports')}
            >
              <ClipboardText className="h-4 w-4" />
              <span>Review Incoming Reports</span>
            </Button>
            <Button
              variant="outline"
              className="text-white border-white/20 bg-white/10 hover:bg-white/20 gap-2 font-semibold"
              onClick={() => (location.hash = '/pets')}
            >
              <Dog className="h-4 w-4" />
              <span>Explore Adoption Ready</span>
            </Button>
          </div>
        </div>
        <div className="absolute right-8 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden md:block">
          <PawPrint className="w-64 h-64 rotate-[-15deg]" />
        </div>
      </Card>

      {/* 6 KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Rescue Reports"
          value={stats?.reports}
          icon={ClipboardText}
          tone="green"
          delta="Total alerts"
        />
        <StatCard
          label="Pending Review"
          value={stats?.pendingReports}
          icon={Clock}
          tone="amber"
          delta="Needs triage"
        />
        <StatCard
          label="Active Operations"
          value={stats?.activeRescues}
          icon={Handshake}
          tone="blue"
          delta="In field"
        />
        <StatCard
          label="Animals in Care"
          value={stats?.pets}
          icon={Dog}
          tone="purple"
          delta="Shelter & clinic"
        />
        <StatCard
          label="Ready for Home"
          value={stats?.availablePets}
          icon={Sparkle}
          tone="green"
          delta="Available"
        />
        <StatCard
          label="Adoptions"
          value={stats?.completedAdoptions}
          icon={CheckCircle}
          tone="rose"
          delta="Finalized"
        />
      </div>

      {/* Recharts Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 gsap-card-hover">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Rescue Intake & Adoption Trends</CardTitle>
              <CardDescription>Monthly volume of reported animals vs. finalized adoptions</CardDescription>
            </div>
            <Badge variant="outline" className="text-xs text-primary">Live Trajectory</Badge>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rescuesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#246c4c" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#246c4c" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="adoptionsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c24949" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#c24949" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                  <XAxis dataKey="month" stroke="#7d8c82" fontSize={11} tickLine={false} />
                  <YAxis stroke="#7d8c82" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      fontSize: '12px'
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <Area
                    type="monotone"
                    dataKey="rescues"
                    name="Rescue Cases"
                    stroke="#246c4c"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#rescuesGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="adoptions"
                    name="Adoptions"
                    stroke="#c24949"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#adoptionsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="gsap-card-hover">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Rescued Species Ratio</CardTitle>
            <CardDescription>Breakdown of companions under care</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData.length ? pieData : [{ name: 'Pets', value: 1 }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      fontSize: '12px'
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Overview Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Recent Rescue Reports</CardTitle>
              <CardDescription>Latest alerts from community members</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary text-xs gap-1"
              onClick={() => (location.hash = '/reports')}
            >
              <span>View all</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {reports.length ? (
              <div className="divide-y">
                {reports.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${r.urgency === 'HIGH' ? 'bg-destructive/15 text-destructive' : 'bg-primary/10 text-primary'}`}>
                        <PawPrint className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate text-foreground">
                          {r.animalDescription}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{r.location}</span>
                        </div>
                      </div>
                    </div>
                    <Status value={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty title="No reports yet" text="Emergency alerts will be listed here." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Animals Awaiting Homes</CardTitle>
              <CardDescription>Companions ready for adoption placement</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary text-xs gap-1"
              onClick={() => (location.hash = '/pets')}
            >
              <span>Browse directory</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {pets.length ? (
              <div className="divide-y">
                {pets.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        {(p.species || '').toLowerCase().includes('cat') ? (
                          <Cat className="h-5 w-5" weight="duotone" />
                        ) : (p.species || '').toLowerCase().includes('bird') ? (
                          <Bird className="h-5 w-5" weight="duotone" />
                        ) : (
                          <Dog className="h-5 w-5" weight="duotone" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate text-foreground">
                          {p.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {p.breed || p.species} • {p.ageMonths != null ? `${p.ageMonths} mo` : 'Age unknown'}
                        </div>
                      </div>
                    </div>
                    <Status value={p.status} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty title="No pets registered" text="Pet profiles will appear here." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Dashboard;
