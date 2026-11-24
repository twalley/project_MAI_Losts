using MAI_Losts_API.Services;
using Microsoft.AspNetCore.Mvc;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Legal")]
public class LegalController(LegalService legal) : ControllerBase
{
    [HttpGet("Terms")] public IActionResult Terms() => Ok(legal.Dto());
}
