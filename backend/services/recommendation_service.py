import logging
from typing import Any, Dict, List, Optional
from ..models.transport import TransportOption
from ..models.recommendation import RecommendationResponse

logger = logging.getLogger("marga.services.recommendation")


class RecommendationService:
    """
    Deterministic and explainable recommendation scoring engine.
    Supports: 'cheapest', 'fastest', and 'balanced' multi-attribute optimization.
    """

    def compute_recommendation(
        self,
        transport_options: List[TransportOption],
        preference: str = "cheapest",
        distance_km: Optional[float] = None
    ) -> RecommendationResponse:
        """
        Evaluate transport options against user preference using deterministic heuristics.
        """
        if not transport_options:
            raise ValueError("No transport options provided for recommendation.")

        pref = preference.strip().lower()
        if pref not in ("cheapest", "fastest", "balanced"):
            pref = "cheapest"

        # Practical boundary filtering: exclude walking for long distances (> 3 km)
        dist = distance_km or 5.0
        candidate_options = transport_options
        if dist > 3.0:
            candidate_options = [opt for opt in transport_options if opt.mode != "walking"]
            if not candidate_options:
                candidate_options = transport_options

        if pref == "cheapest":
            # Sort by cost ascending, tie-break on time
            sorted_opts = sorted(
                candidate_options,
                key=lambda o: (o.estimated_cost_inr, o.estimated_time_minutes)
            )
            best = sorted_opts[0]
            max_cost = max(o.estimated_cost_inr for o in transport_options)
            savings = max_cost - best.estimated_cost_inr

            reason = (
                f"Selected {best.name} as the most economical option at ₹{best.estimated_cost_inr}. "
                f"Saves up to ₹{savings} compared to higher-tier options while reaching in ~{best.estimated_time_minutes} mins."
            )
            ranking = [
                {"mode": o.mode, "name": o.name, "cost": o.estimated_cost_inr, "time": o.estimated_time_minutes}
                for o in sorted_opts
            ]

        elif pref == "fastest":
            # Sort by time ascending, tie-break on cost
            sorted_opts = sorted(
                transport_options,
                key=lambda o: (o.estimated_time_minutes, o.estimated_cost_inr)
            )
            best = sorted_opts[0]
            max_time = max(o.estimated_time_minutes for o in transport_options)
            saved_mins = max_time - best.estimated_time_minutes

            reason = (
                f"Selected {best.name} for the shortest transit time (~{best.estimated_time_minutes} mins). "
                f"Saves up to {saved_mins} mins over slower surface alternatives for ₹{best.estimated_cost_inr}."
            )
            ranking = [
                {"mode": o.mode, "name": o.name, "time": o.estimated_time_minutes, "cost": o.estimated_cost_inr}
                for o in sorted_opts
            ]

        else:  # balanced
            # Normalize costs and times to [0, 1] scale
            min_c = min(o.estimated_cost_inr for o in candidate_options)
            max_c = max(o.estimated_cost_inr for o in candidate_options)
            c_range = max_c - min_c if max_c > min_c else 1.0

            min_t = min(o.estimated_time_minutes for o in candidate_options)
            max_t = max(o.estimated_time_minutes for o in candidate_options)
            t_range = max_t - min_t if max_t > min_t else 1.0

            scored_opts = []
            for opt in candidate_options:
                norm_cost = (opt.estimated_cost_inr - min_c) / c_range
                norm_time = (opt.estimated_time_minutes - min_t) / t_range
                # Equal weights: 50% cost, 50% time
                composite_score = round(norm_cost * 0.5 + norm_time * 0.5, 4)
                scored_opts.append((opt, composite_score))

            scored_opts.sort(key=lambda item: item[1])
            best, best_score = scored_opts[0]

            reason = (
                f"Selected {best.name} as the optimal balanced option between travel time (~{best.estimated_time_minutes} mins) "
                f"and budget (₹{best.estimated_cost_inr}), achieving the top composite utility score."
            )
            ranking = [
                {
                    "mode": o.mode,
                    "name": o.name,
                    "score": score,
                    "cost": o.estimated_cost_inr,
                    "time": o.estimated_time_minutes
                }
                for o, score in scored_opts
            ]

        comparison_info = {
            "preference": pref,
            "evaluated_options_count": len(candidate_options),
            "scoring_strategy": "deterministic_multi_attribute_utility",
            "ranking": ranking
        }

        return RecommendationResponse(
            success=True,
            preference=pref,
            recommended_option=best,
            reason=reason,
            comparison=comparison_info
        )


recommendation_service = RecommendationService()
