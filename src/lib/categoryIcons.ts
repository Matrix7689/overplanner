// The component for every icon name in shared/categoryIcons.ts. Imported one by
// one so the rest of Lucide stays out of the bundle; the type makes a missing
// or misspelled one fail the typecheck.
import {
  Apple, Archive, Baby, Banknote, Bed, Beer, Bell, Bike, BookOpen, Bookmark, Bot, Brain, Briefcase, Building,
  Bus, Cake, Calculator, Calendar, Camera, Car, Carrot, Cat, ChartLine, ChefHat, Church, Clapperboard,
  ClipboardList, Clock, Cloud, Code, Coffee, Compass, Cookie, Cpu, CreditCard, CupSoda, Dices, Disc3, Dog,
  Dumbbell, Factory, FileText, Film, Flag, Flame, Flower, Folder, Footprints, Fuel, Gamepad2, Gem, Gift,
  Glasses, Globe, GraduationCap, Hammer, HandHeart, Handshake, Headphones, Heart, HeartHandshake, HeartPulse,
  House, IceCreamCone, Image, Key, Lamp, Landmark, Languages, Laptop, Leaf, Lightbulb, List, ListChecks, Lock,
  Luggage, Mail, Map, MapPin, Medal, Megaphone, Mic, Microscope, Moon, Mountain, Music, Newspaper,
  NotebookPen, Package, Palette, PartyPopper, PawPrint, Phone, PiggyBank, Pill, Pizza, Plane, Podcast,
  Presentation, Printer, Puzzle, Receipt, Recycle, Rocket, Scale, School, Scissors, Server, Shapes, Ship,
  Shirt, ShoppingBag, ShoppingCart, Smartphone, Sofa, Soup, Sparkles, Sprout, Star, Stethoscope, Store, Sun,
  Tag, Target, Tent, Terminal, Ticket, TrainFront, TreePine, Trophy, Truck, Tv, Umbrella, User, Users,
  Utensils, Volleyball, Wallet, WashingMachine, Watch, Waves, Wifi, Wine, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "../../shared/categoryIcons";

export const ICONS: Record<IconName, LucideIcon> = {
  user: User, users: Users, baby: Baby, heart: Heart, "heart-handshake": HeartHandshake,
  "hand-heart": HandHeart, handshake: Handshake, "party-popper": PartyPopper, gift: Gift, cake: Cake,
  "paw-print": PawPrint, dog: Dog, cat: Cat, utensils: Utensils, coffee: Coffee, "cup-soda": CupSoda,
  wine: Wine, beer: Beer, pizza: Pizza, apple: Apple, carrot: Carrot, cookie: Cookie, soup: Soup,
  "chef-hat": ChefHat, "ice-cream-cone": IceCreamCone, house: House, building: Building, store: Store,
  school: School, landmark: Landmark, church: Church, "map-pin": MapPin, map: Map, bed: Bed, sofa: Sofa,
  lamp: Lamp, key: Key, hammer: Hammer, wrench: Wrench, "washing-machine": WashingMachine, leaf: Leaf,
  sprout: Sprout, flower: Flower, "tree-pine": TreePine, sun: Sun, moon: Moon, cloud: Cloud,
  umbrella: Umbrella, mountain: Mountain, waves: Waves, flame: Flame, plane: Plane, car: Car, bus: Bus,
  "train-front": TrainFront, bike: Bike, ship: Ship, tent: Tent, luggage: Luggage, compass: Compass,
  globe: Globe, fuel: Fuel, "shopping-bag": ShoppingBag, "shopping-cart": ShoppingCart, shirt: Shirt,
  gem: Gem, watch: Watch, glasses: Glasses, package: Package, truck: Truck, wallet: Wallet,
  "credit-card": CreditCard, "piggy-bank": PiggyBank, receipt: Receipt, banknote: Banknote,
  "chart-line": ChartLine, briefcase: Briefcase, "file-text": FileText, folder: Folder,
  "clipboard-list": ClipboardList, calendar: Calendar, clock: Clock, mail: Mail, phone: Phone,
  megaphone: Megaphone, presentation: Presentation, "graduation-cap": GraduationCap, "book-open": BookOpen,
  languages: Languages, microscope: Microscope, calculator: Calculator, scale: Scale, factory: Factory,
  tv: Tv, film: Film, clapperboard: Clapperboard, camera: Camera, image: Image, music: Music, "disc-3": Disc3,
  headphones: Headphones, mic: Mic, podcast: Podcast, "gamepad-2": Gamepad2, dices: Dices, puzzle: Puzzle,
  ticket: Ticket, palette: Palette, "notebook-pen": NotebookPen, newspaper: Newspaper,
  "heart-pulse": HeartPulse, stethoscope: Stethoscope, pill: Pill, brain: Brain, dumbbell: Dumbbell,
  footprints: Footprints, volleyball: Volleyball, trophy: Trophy, medal: Medal, target: Target,
  scissors: Scissors, laptop: Laptop, smartphone: Smartphone, code: Code, terminal: Terminal, server: Server,
  bot: Bot, cpu: Cpu, wifi: Wifi, printer: Printer, lock: Lock, tag: Tag, list: List,
  "list-checks": ListChecks, shapes: Shapes, star: Star, flag: Flag, bookmark: Bookmark, archive: Archive,
  lightbulb: Lightbulb, sparkles: Sparkles, rocket: Rocket, zap: Zap, bell: Bell, recycle: Recycle,
};
