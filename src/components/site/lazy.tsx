"use client";

/**
 * Options lourdes des sites (pizza, « Compose ton… », mode cinéma, film, décor de fêtes, vitrine, roue…) :
 * leur code n'est téléchargé que si le site les utilise. Le rendu reste identique (préparé sur le serveur),
 * mais un site sans ces options s'ouvre plus vite sur téléphone.
 */
import dynamic from "next/dynamic";

export const PizzaStudio = dynamic(() => import("./PizzaStudio").then((m) => m.PizzaStudio));
export const PizzaTeaser = dynamic(() => import("./PizzaStudio").then((m) => m.PizzaTeaser));
export const ComposeStudio = dynamic(() => import("./ComposeStudio").then((m) => m.ComposeStudio));
export const ComposeTeaser = dynamic(() => import("./ComposeStudio").then((m) => m.ComposeTeaser));
export const CinemaHero = dynamic(() => import("./CinemaHero").then((m) => m.CinemaHero));
export const VideoFilm = dynamic(() => import("./VideoFilm").then((m) => m.VideoFilm));
export const FlavorShow = dynamic(() => import("./FlavorShow").then((m) => m.FlavorShow));
export const FestiveBackdrop = dynamic(() => import("./FestiveDecor").then((m) => m.FestiveBackdrop));
export const FestiveRain = dynamic(() => import("./FestiveDecor").then((m) => m.FestiveRain));
export const FestiveScene = dynamic(() => import("./FestiveDecor").then((m) => m.FestiveScene));
export const Showcase = dynamic(() => import("./Showcase").then((m) => m.Showcase));
export const WheelGame = dynamic(() => import("./SiteNew").then((m) => m.WheelGame));
